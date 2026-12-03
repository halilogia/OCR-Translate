// Debounce - Phase 3: Performance optimization utilities
class Debouncer {
  #scrollCallback;
  #resizeCallback;
  #scrollTimeout;
  #resizeTimeout;
  #scrollRAF;
  #resizeRAF;
  #isScrolling;
  #isResizing;
  #scrollDebounceTime;
  #resizeDebounceTime;
  #intersectionObserver;
  #lazyProcessedElements;

  constructor(options = {}) {
    this.#scrollDebounceTime = options.scrollDebounceTime ?? 150;
    this.#resizeDebounceTime = options.resizeDebounceTime ?? 200;
    this.#scrollCallback = null;
    this.#resizeCallback = null;
    this.#isScrolling = false;
    this.#isResizing = false;
    this.#lazyProcessedElements = new Set();
  }

  debounceScroll(callback) {
    this.#scrollCallback = callback;
    
    const handleScroll = () => {
      if (!this.#isScrolling) {
        this.#isScrolling = true;
        
        if (this.#scrollRAF) {
          cancelAnimationFrame(this.#scrollRAF);
        }
        
        this.#scrollRAF = requestAnimationFrame(() => {
          if (this.#scrollTimeout) {
            clearTimeout(this.#scrollTimeout);
          }
          
          this.#scrollTimeout = setTimeout(() => {
            if (this.#scrollCallback) {
              this.#scrollCallback();
            }
            this.#isScrolling = false;
          }, this.#scrollDebounceTime);
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (this.#scrollTimeout) clearTimeout(this.#scrollTimeout);
      if (this.#scrollRAF) cancelAnimationFrame(this.#scrollRAF);
    };
  }

  throttleScroll(callback, limit = 100) {
    let lastScrollTime = 0;
    
    const handleScroll = () => {
      const now = Date.now();
      
      if (now - lastScrollTime >= limit) {
        lastScrollTime = now;
        if (callback) {
          requestAnimationFrame(callback);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }

  debounceResize(callback) {
    this.#resizeCallback = callback;
    
    const handleResize = () => {
      if (this.#isResizing) {
        if (this.#resizeRAF) {
          cancelAnimationFrame(this.#resizeRAF);
        }
      }
      
      this.#isResizing = true;
      
      this.#resizeRAF = requestAnimationFrame(() => {
        if (this.#resizeTimeout) {
          clearTimeout(this.#resizeTimeout);
        }
        
        this.#resizeTimeout = setTimeout(() => {
          if (this.#resizeCallback) {
            this.#resizeCallback({
              width: window.innerWidth,
              height: window.innerHeight
            });
          }
          this.#isResizing = false;
        }, this.#resizeDebounceTime);
      });
    };

    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (this.#resizeTimeout) clearTimeout(this.#resizeTimeout);
      if (this.#resizeRAF) cancelAnimationFrame(this.#resizeRAF);
    };
  }

  setupIntersectionObserver(options = {}) {
    const defaultOptions = {
      root: null,
      rootMargin: '100px',
      threshold: 0.1,
      ...options
    };

    const callback = (entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (options.onIntersect) {
            options.onIntersect(entry, observer);
          }
          
          if (options.autoUnobserve) {
            observer.unobserve(entry.target);
          }
        } else if (options.onNotIntersect) {
          options.onNotIntersect(entry, observer);
        }
      }
    };

    this.#intersectionObserver = new IntersectionObserver(callback, defaultOptions);
    
    return this.#intersectionObserver;
  }

  observe(element, callback) {
    if (!this.#intersectionObserver) {
      this.setupIntersectionObserver({
        onIntersect: (entry) => {
          if (callback) {
            callback(entry);
          }
        },
        autoUnobserve: true
      });
    }
    
    this.#intersectionObserver.observe(element);
    this.#lazyProcessedElements.add(element);
    
    return () => {
      this.#intersectionObserver.unobserve(element);
      this.#lazyProcessedElements.delete(element);
    };
  }

  observeMultiple(elements, callback) {
    if (!this.#intersectionObserver) {
      this.setupIntersectionObserver({
        onIntersect: (entry) => {
          if (callback) {
            callback(entry);
          }
        },
        autoUnobserve: true
      });
    }
    
    for (const element of elements) {
      this.#intersectionObserver.observe(element);
      this.#lazyProcessedElements.add(element);
    }
  }

  unobserve(element) {
    if (this.#intersectionObserver) {
      this.#intersectionObserver.unobserve(element);
      this.#lazyProcessedElements.delete(element);
    }
  }

  unobserveAll() {
    for (const element of this.#lazyProcessedElements) {
      if (this.#intersectionObserver) {
        this.#intersectionObserver.unobserve(element);
      }
    }
    this.#lazyProcessedElements.clear();
  }

  disconnect() {
    if (this.#intersectionObserver) {
      this.#intersectionObserver.disconnect();
      this.#intersectionObserver = null;
    }
    this.#lazyProcessedElements.clear();
  }

  createAnimationFrameThrottle() {
    let rafId = null;
    let lastArgs = null;

    const throttled = (...args) => {
      lastArgs = args;

      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
        });
      }
    };

    throttled.flush = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    return throttled;
  }

  createMicroTaskDebounce() {
    let microTaskId = null;

    const debounced = (callback, ...args) => {
      if (microTaskId !== null) {
        clearTimeout(microTaskId);
      }

      microTaskId = setTimeout(() => {
        callback(...args);
        microTaskId = null;
      }, 0);
    };

    debounced.cancel = () => {
      if (microTaskId !== null) {
        clearTimeout(microTaskId);
        microTaskId = null;
      }
    };

    return debounced;
  }

  createRAFDebounce() {
    let rafId = null;

    const debounced = (callback, ...args) => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }

      rafId = requestAnimationFrame(() => {
        callback(...args);
        rafId = null;
      });
    };

    debounced.cancel = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    return debounced;
  }

  isScrolling() {
    return this.#isScrolling;
  }

  isResizing() {
    return this.#isResizing;
  }

  destroy() {
    this.disconnect();
    
    if (this.#scrollTimeout) clearTimeout(this.#scrollTimeout);
    if (this.#resizeTimeout) clearTimeout(this.#resizeTimeout);
    if (this.#scrollRAF) cancelAnimationFrame(this.#scrollRAF);
    if (this.#resizeRAF) cancelAnimationFrame(this.#resizeRAF);
  }
}

const debouncer = new Debouncer();

function debounce(func, wait = 300) {
  let timeoutId = null;

  const debounced = function (...args) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func.apply(this, args);
      timeoutId = null;
    }, wait);
  };

  debounced.cancel = function () {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  debounced.flush = function () {
    if (timeoutId) {
      clearTimeout(timeoutId);
      func.apply(this);
      timeoutId = null;
    }
  };

  return debounced;
}

function throttle(func, limit = 100) {
  let inThrottle = false;
  let lastArgs = null;
  let lastResult = null;

  const throttled = function (...args) {
    if (!inThrottle) {
      inThrottle = true;
      
      lastResult = func.apply(this, args);
      
      setTimeout(() => {
        inThrottle = false;
        if (lastArgs) {
          lastArgs = null;
        }
      }, limit);
    } else {
      lastArgs = args;
    }

    return lastResult;
  };

  throttled.flush = function () {
    if (lastArgs !== null) {
      lastResult = func.apply(this, lastArgs);
      lastArgs = null;
    }
    return lastResult;
  };

  return throttled;
}

function rafDebounce(func) {
  let rafId = null;

  const debounced = function (...args) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }

    rafId = requestAnimationFrame(() => {
      func.apply(this, args);
      rafId = null;
    });
  };

  debounced.cancel = function () {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return debounced;
}
