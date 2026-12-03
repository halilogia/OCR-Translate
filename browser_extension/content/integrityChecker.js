// Integrity Checker - Phase 3: Preserve original manga layout
class IntegrityChecker {
  #panels;
  #originalLayouts;
  #textFlows;
  #detectedPanels;
  #config;

  constructor(config = {}) {
    this.#panels = new Map();
    this.#originalLayouts = new Map();
    this.#textFlows = new Map();
    this.#detectedPanels = [];
    this.#config = {
      panelDetectionThreshold: 0.8,
      minPanelSize: { width: 50, height: 50 },
      maxPanelSize: { width: 5000, height: 5000 },
      textFlowMargin: 5,
      enablePanelDetection: config.enablePanelDetection ?? true,
      enableTextFlowPreservation: config.enableTextFlowPreservation ?? true,
      enableMixedScriptHandling: config.enableMixedScriptHandling ?? true,
      ...config
    };
  }

  detectPanels(imageElement) {
    if (!this.#config.enablePanelDetection) {
      return [];
    }

    const panels = [];
    const imageRect = imageElement.getBoundingClientRect();
    
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = imageElement.naturalWidth || imageRect.width;
      canvas.height = imageElement.naturalHeight || imageRect.height;
      
      ctx.drawImage(imageElement, 0, 0);
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const panelRegions = this.findPanelRegions(imageData);
      
      for (const region of panelRegions) {
        const panelId = this.generatePanelId();
        
        const panel = {
          id: panelId,
          x: region.x,
          y: region.y,
          width: region.width,
          height: region.height,
          confidence: region.confidence,
          boundaries: this.calculateBoundaries(region),
          textRegions: [],
          originalTextFlow: null
        };
        
        panels.push(panel);
        this.#panels.set(panelId, panel);
      }
      
      this.#detectedPanels = panels;
      
    } catch (error) {
      console.error('Error detecting panels:', error);
    }
    
    return panels;
  }

  findPanelRegions(imageData) {
    const regions = [];
    const { data, width, height } = imageData;
    
    const blockSize = 20;
    const gridWidth = Math.ceil(width / blockSize);
    const gridHeight = Math.ceil(height / blockSize);
    
    const isTextBlock = (gx, gy) => {
      const startX = gx * blockSize;
      const startY = gy * blockSize;
      
      let darkPixels = 0;
      let totalPixels = 0;
      
      for (let y = startY; y < startY + blockSize && y < height; y++) {
        for (let x = startX; x < startX + blockSize && x < width; x++) {
          const index = (y * width + x) * 4;
          const brightness = (data[index] + data[index + 1] + data[index + 2]) / 3;
          
          if (brightness < 128) {
            darkPixels++;
          }
          totalPixels++;
        }
      }
      
      return darkPixels / totalPixels > 0.3;
    };
    
    const grid = [];
    for (let gy = 0; gy < gridHeight; gy++) {
      grid[gy] = [];
      for (let gx = 0; gx < gridWidth; gx++) {
        grid[gy][gx] = isTextBlock(gx, gy);
      }
    }
    
    const visited = new Set();
    
    const floodFill = (startGx, startGy) => {
      const region = { x: startGx * blockSize, y: startGy * blockSize, width: 0, height: 0 };
      const stack = [[startGx, startGy]];
      const pixels = [];
      
      while (stack.length > 0) {
        const [gx, gy] = stack.pop();
        const key = `${gx},${gy}`;
        
        if (visited.has(key)) continue;
        if (gx < 0 || gx >= gridWidth || gy < 0 || gy >= gridHeight) continue;
        if (!grid[gy][gx]) continue;
        
        visited.add(key);
        pixels.push({ gx, gy });
        
        stack.push([gx + 1, gy]);
        stack.push([gx - 1, gy]);
        stack.push([gx, gy + 1]);
        stack.push([gx, gy - 1]);
      }
      
      if (pixels.length > 10) {
        const gxCoords = pixels.map(p => p.gx);
        const gyCoords = pixels.map(p => p.gy);
        
        region.x = Math.min(...gxCoords) * blockSize;
        region.y = Math.min(...gyCoords) * blockSize;
        region.width = (Math.max(...gxCoords) - Math.min(...gxCoords) + 1) * blockSize;
        region.height = (Math.max(...gyCoords) - Math.min(...gyCoords) + 1) * blockSize;
        region.confidence = Math.min(1, pixels.length / 500);
        
        return region;
      }
      
      return null;
    };
    
    for (let gy = 0; gy < gridHeight; gy++) {
      for (let gx = 0; gx < gridWidth; gx++) {
        if (grid[gy][gx] && !visited.has(`${gx},${gy}`)) {
          const region = floodFill(gx, gy);
          if (region) {
            const minSize = this.#config.minPanelSize;
            const maxSize = this.#config.maxPanelSize;
            
            if (region.width >= minSize.width && region.height >= minSize.height &&
                region.width <= maxSize.width && region.height <= maxSize.height) {
              regions.push(region);
            }
          }
        }
      }
    }
    
    return this.mergeOverlappingRegions(regions);
  }

  mergeOverlappingRegions(regions) {
    if (regions.length <= 1) return regions;
    
    const merged = [];
    const used = new Set();
    
    for (let i = 0; i < regions.length; i++) {
      if (used.has(i)) continue;
      
      let current = { ...regions[i] };
      used.add(i);
      
      for (let j = i + 1; j < regions.length; j++) {
        if (used.has(j)) continue;
        
        const other = regions[j];
        
        if (this.regionsOverlap(current, other)) {
          current.x = Math.min(current.x, other.x);
          current.y = Math.min(current.y, other.y);
          current.width = Math.max(current.x + current.width, other.x + other.width) - current.x;
          current.height = Math.max(current.y + current.height, other.y + other.height) - current.y;
          current.confidence = Math.max(current.confidence, other.confidence);
          
          used.add(j);
        }
      }
      
      merged.push(current);
    }
    
    return merged;
  }

  regionsOverlap(a, b) {
    const margin = this.#config.textFlowMargin;
    return !(a.x + a.width + margin < b.x || 
             b.x + b.width + margin < a.x || 
             a.y + a.height + margin < b.y || 
             b.y + b.height + margin < a.y);
  }

  calculateBoundaries(region) {
    return {
      left: region.x,
      right: region.x + region.width,
      top: region.y,
      bottom: region.y + region.height,
      centerX: region.x + region.width / 2,
      centerY: region.y + region.height / 2
    };
  }

  preserveTextFlow(textRegions, panelId) {
    if (!this.#config.enableTextFlowPreservation) {
      return textRegions;
    }

    const sortedRegions = this.sortTextRegionsByFlow(textRegions);
    
    const panel = this.#panels.get(panelId);
    if (panel) {
      panel.originalTextFlow = sortedRegions.map(r => ({
        id: r.id,
        order: r.order,
        line: r.line,
        column: r.column
      }));
      
      this.#textFlows.set(panelId, panel.originalTextFlow);
    }
    
    return sortedRegions;
  }

  sortTextRegionsByFlow(textRegions) {
    const regionsWithPosition = textRegions.map((region, index) => ({
      ...region,
      originalIndex: index,
      order: index
    }));

    const verticalThreshold = 0.6;
    const isPredominantlyVertical = regionsWithPosition.every(r => 
      r.height > r.width * verticalThreshold
    );

    if (isPredominantlyVertical) {
      return regionsWithPosition.sort((a, b) => {
        const xDiff = Math.abs(a.x - b.x);
        
        if (xDiff < 20) {
          return a.y - b.y;
        }
        
        return a.x - b.x;
      });
    }

    return regionsWithPosition.sort((a, b) => {
      const yDiff = Math.abs(a.y - b.y);
      
      if (yDiff < 20) {
        return a.x - b.x;
      }
      
      return a.y - b.y;
    });
  }

  handleMixedScripts(text, config = {}) {
    if (!this.#config.enableMixedScriptHandling) {
      return [{ text, script: 'auto' }];
    }

    const segments = [];
    let currentSegment = { text: '', script: null };
    
    const patterns = {
      japanese: /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3000-\u303f]/g,
      english: /[a-zA-Z]/g,
      numbers: /[0-9\u0966-\u096f\u0660-\u0669]/g,
      punctuation: /[.,!?;:()[\]{}'""\u3000-\u303f]/g,
      latin: /[\u00c0-\u024f\u1e00-\u1eff]/g
    };
    
    const analyzeChar = (char) => {
      if (patterns.japanese.test(char)) return 'japanese';
      if (patterns.english.test(char)) return 'english';
      if (patterns.numbers.test(char)) return 'numbers';
      if (patterns.latin.test(char)) return 'latin';
      if (patterns.punctuation.test(char)) return 'punctuation';
      return 'other';
    };
    
    const getDominantScript = (text) => {
      const scriptCounts = {};
      
      for (const char of text) {
        const script = analyzeChar(char);
        scriptCounts[script] = (scriptCounts[script] || 0) + 1;
      }
      
      let maxCount = 0;
      let dominantScript = 'other';
      
      for (const [script, count] of Object.entries(scriptCounts)) {
        if (count > maxCount && script !== 'other' && script !== 'punctuation') {
          maxCount = count;
          dominantScript = script;
        }
      }
      
      return dominantScript;
    };
    
    for (const char of text) {
      const charScript = analyzeChar(char);
      const currentScript = currentSegment.script || charScript;
      
      if (charScript === currentScript || charScript === 'punctuation') {
        currentSegment.text += char;
      } else {
        if (currentSegment.text) {
          currentSegment.script = currentSegment.script || getDominantScript(currentSegment.text);
          segments.push({ ...currentSegment });
        }
        
        currentSegment = { text: char, script: charScript };
      }
    }
    
    if (currentSegment.text) {
      currentSegment.script = currentSegment.script || getDominantScript(currentSegment.text);
      segments.push({ ...currentSegment });
    }
    
    return segments.map(segment => ({
      text: segment.text,
      script: segment.script,
      isVertical: config.forceVertical || (segment.script === 'japanese' && config.preferVertical),
      needsFurigana: segment.script === 'japanese' && config.detectFurigana
    }));
  }

  detectScriptDirection(text) {
    const segments = this.handleMixedScripts(text);
    
    if (segments.length === 0) {
      return { direction: 'horizontal', confidence: 0 };
    }
    
    let japaneseCount = 0;
    let englishCount = 0;
    let totalCount = 0;
    
    for (const segment of segments) {
      if (segment.script === 'japanese') {
        japaneseCount += segment.text.length;
      } else if (segment.script === 'english' || segment.script === 'latin') {
        englishCount += segment.text.length;
      }
      totalCount += segment.text.length;
    }
    
    const japaneseRatio = japaneseCount / totalCount;
    
    let direction;
    let confidence;
    
    if (japaneseRatio > 0.5) {
      direction = 'vertical';
      confidence = japaneseRatio;
    } else {
      direction = 'horizontal';
      confidence = 1 - japaneseRatio;
    }
    
    return { direction, confidence };
  }

  storeOriginalLayout(elementId, layoutData) {
    this.#originalLayouts.set(elementId, {
      ...layoutData,
      timestamp: Date.now()
    });
  }

  getOriginalLayout(elementId) {
    return this.#originalLayouts.get(elementId) || null;
  }

  restoreOriginalLayout(elementId, element) {
    const original = this.#originalLayouts.get(elementId);
    if (!original || !element) return false;
    
    if (original.fontSize) {
      element.style.fontSize = original.fontSize;
    }
    if (original.fontFamily) {
      element.style.fontFamily = original.fontFamily;
    }
    if (original.color) {
      element.style.color = original.color;
    }
    if (original.position) {
      element.style.position = original.position;
    }
    if (original.left !== undefined) {
      element.style.left = original.left;
    }
    if (original.top !== undefined) {
      element.style.top = original.top;
    }
    if (original.width) {
      element.style.width = original.width;
    }
    if (original.height) {
      element.style.height = original.height;
    }
    
    return true;
  }

  checkLayoutIntegrity(replacedElement, originalLayout) {
    const currentRect = replacedElement.getBoundingClientRect();
    const originalRect = originalLayout.rect;
    
    const tolerance = 5;
    
    const widthDiff = Math.abs(currentRect.width - originalRect.width);
    const heightDiff = Math.abs(currentRect.height - originalRect.height);
    
    const isWidthValid = widthDiff <= tolerance;
    const isHeightValid = heightDiff <= tolerance;
    
    const areaOverlap = this.calculateOverlap(currentRect, originalRect);
    const overlapRatio = areaOverlap / (originalRect.width * originalRect.height);
    
    const integrityScore = overlapRatio * 0.8 + (isWidthValid ? 0.1 : 0) + (isHeightValid ? 0.1 : 0);
    
    return {
      isValid: integrityScore > 0.7,
      integrityScore: integrityScore,
      issues: {
        width: !isWidthValid ? `Width diff: ${widthDiff}px` : null,
        height: !isHeightValid ? `Height diff: ${heightDiff}px` : null,
        overlap: overlapRatio < 0.8 ? `Overlap: ${overlapRatio * 100}%` : null
      }
    };
  }

  calculateOverlap(rect1, rect2) {
    const x1 = Math.max(rect1.left, rect2.left);
    const y1 = Math.max(rect1.top, rect2.top);
    const x2 = Math.min(rect1.right, rect2.right);
    const y2 = Math.min(rect1.bottom, rect2.bottom);
    
    if (x2 < x1 || y2 < y1) {
      return 0;
    }
    
    return (x2 - x1) * (y2 - y1);
  }

  getPanelById(panelId) {
    return this.#panels.get(panelId) || null;
  }

  getAllPanels() {
    return Array.from(this.#panels.values());
  }

  getTextFlow(panelId) {
    return this.#textFlows.get(panelId) || null;
  }

  clearPanels() {
    this.#panels.clear();
    this.#textFlows.clear();
    this.#detectedPanels = [];
  }

  updateConfig(newConfig) {
    this.#config = { ...this.#config, ...newConfig };
  }

  generatePanelId() {
    return `panel-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  destroy() {
    this.clearPanels();
    this.#originalLayouts.clear();
  }
}

const integrityChecker = new IntegrityChecker();
