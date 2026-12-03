"""
LaMA Model Architecture
Fast Fourier Convolution NeurIPS 2020
"""

import torch
import torch.nn as nn
import torch.nn.functional as F


class DepthWiseSeparableConv(nn.Module):
    def __init__(self, in_dim, out_dim, *args, **kwargs):
        super().__init__()
        if "groups" in kwargs:
            del kwargs["groups"]

        self.depthwise = nn.Conv2d(in_dim, in_dim, *args, groups=in_dim, **kwargs)
        self.pointwise = nn.Conv2d(in_dim, out_dim, kernel_size=1)

    def forward(self, x):
        out = self.depthwise(x)
        out = self.pointwise(out)
        return out


class LAModel(nn.Module):
    """
    LaMA (Large Mask Inpainting) modeli.
    Fast Fourier Convolution tabanlı.
    """

    def __init__(self):
        super().__init__()

        self.generator = FFCResnetGenerator(
            input_nc=3,
            output_nc=3,
            ngf=64,
            n_downsampling=3,
            n_blocks=9,
            norm_layer=nn.InstanceNorm2d,
            padding_type="reflect",
            activation_layer=nn.ReLU,
            upsample_layer=nn.Upsample,
        )

    def forward(self, image, mask):
        masked_image = image * (1 - mask)
        inpainted = self.generator(masked_image, mask)
        return inpainted


class FFCResnetBlock(nn.Module):
    def __init__(
        self,
        dim,
        padding_type,
        norm_layer,
        activation_layer=nn.ReLU,
        dilation=1,
        inline=False,
        **conv_kwargs,
    ):
        super().__init__()

        self.conv1 = FFCBNRelu(
            dim,
            dim,
            kernel_size=3,
            padding=dilation,
            norm_layer=norm_layer,
            activation_layer=activation_layer,
            dilation=dilation,
            **conv_kwargs,
        )

        self.conv2 = FFCBNRelu(
            dim,
            dim,
            kernel_size=3,
            padding=dilation,
            norm_layer=norm_layer,
            activation_layer=activation_layer,
            dilation=dilation,
            **conv_kwargs,
        )

        self.inline = inline

    def forward(self, x):
        if self.inline:
            x_l, x_g = (
                x[:, : -self.conv2.ffc.global_in_num],
                x[:, -self.conv2.ffc.global_in_num :],
            )
        else:
            x_l, x_g = x if type(x) is tuple else (x, 0)

        id_l, id_g = x_l, x_g

        x_l, x_g = self.conv1((x_l, x_g))
        x_l, x_g = self.conv2((x_l, x_g))

        x_l, x_g = id_l + x_l, id_g + x_g

        if self.inline:
            out = torch.cat([x_l, x_g], dim=1)
        else:
            out = (x_l, x_g)

        return out


class FFCBNRelu(nn.Module):
    def __init__(
        self,
        in_channels,
        out_channels,
        kernel_size=3,
        padding=0,
        norm_layer=nn.InstanceNorm2d,
        activation_layer=nn.ReLU,
        dilation=1,
        ratio_gin=0.75,
        ratio_gout=0.75,
        **conv_kwargs,
    ):
        super().__init__()

        self.ffc = FourierUnit(
            in_channels,
            out_channels,
            kernel_size,
            padding=padding,
            dilation=dilation,
            ratio_gin=ratio_gin,
            ratio_gout=ratio_gout,
            **conv_kwargs,
        )

        if norm_layer is not None:
            self.norm_l = norm_layer(int(out_channels * (1 - ratio_gout)))
            self.norm_g = norm_layer(int(out_channels * ratio_gout))
        else:
            self.norm_l = lambda x: x
            self.norm_g = lambda x: x

        if activation_layer is not None:
            self.activation_l = activation_layer(inplace=True)
            self.activation_g = activation_layer(inplace=True)
        else:
            self.activation_l = lambda x: x
            self.activation_g = lambda x: x

    def forward(self, x):
        x_l, x_g = self.ffc(x)
        x_l = self.activation_l(self.norm_l(x_l))
        x_g = self.activation_g(self.norm_g(x_g))
        return x_l, x_g


class FourierUnit(nn.Module):
    def __init__(
        self,
        in_channels,
        out_channels,
        kernel_size=3,
        padding=0,
        dilation=1,
        ratio_gin=0.75,
        ratio_gout=0.75,
        **conv_kwargs,
    ):
        super().__init__()

        self.global_in_num = int(in_channels * ratio_gin)
        self.local_in_num = in_channels - self.global_in_num

        self.conv_l = nn.Conv2d(
            self.local_in_num,
            out_channels - int(out_channels * ratio_gout),
            kernel_size,
            padding=padding,
            dilation=dilation,
            **conv_kwargs,
        )

        self.conv_g = nn.Conv2d(
            self.global_in_num,
            int(out_channels * ratio_gout),
            kernel_size,
            padding=padding,
            dilation=dilation,
            **conv_kwargs,
        )

    def forward(self, x):
        if type(x) is tuple:
            x_l, x_g = x
        else:
            x_l = x[:, : self.local_in_num]
            x_g = x[:, self.local_in_num :]

        out_l = self.conv_l(x_l)
        out_g = self.conv_g(x_g)

        return out_l, out_g


class FFCResnetGenerator(nn.Module):
    def __init__(
        self,
        input_nc,
        output_nc,
        ngf=64,
        n_downsampling=3,
        n_blocks=9,
        norm_layer=nn.BatchNorm2d,
        padding_type="reflect",
        activation_layer=nn.ReLU,
        upsample_layer=nn.Upsample,
        **conv_kwargs,
    ):
        super().__init__()

        model = [
            nn.ReflectionPad2d(3),
            nn.Conv2d(input_nc, ngf, kernel_size=7, padding=0),
            norm_layer(ngf),
            activation_layer(inplace=True),
        ]

        for i in range(n_downsampling):
            mult = 2**i
            model += [
                nn.Conv2d(
                    ngf * mult, ngf * mult * 2, kernel_size=3, stride=2, padding=1
                ),
                norm_layer(ngf * mult * 2),
                activation_layer(inplace=True),
            ]

        mult = 2**n_downsampling

        for i in range(n_blocks):
            model += [
                FFCResnetBlock(
                    ngf * mult,
                    padding_type=padding_type,
                    activation_layer=activation_layer,
                    norm_layer=norm_layer,
                    **conv_kwargs,
                )
            ]

        for i in range(n_downsampling):
            mult = 2 ** (n_downsampling - i)
            model += [
                upsample_layer(scale_factor=2, mode="bilinear", align_corners=True),
                nn.Conv2d(
                    ngf * mult, int(ngf * mult / 2), kernel_size=3, stride=1, padding=1
                ),
                norm_layer(int(ngf * mult / 2)),
                activation_layer(inplace=True),
            ]

        model += [
            nn.ReflectionPad2d(3),
            nn.Conv2d(ngf, output_nc, kernel_size=7, padding=0),
        ]

        self.model = nn.Sequential(*model)

    def forward(self, input, mask):
        return self.model(torch.cat([input, mask], dim=1))
