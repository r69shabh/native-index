#!/usr/bin/env python3
"""Save a clean PNG and convert source pixel boxes to catalog element coordinates."""

import argparse
import io
import json
from pathlib import Path

from PIL import Image, ImageOps


def checked_box(values, bounds):
    x, y, width, height = map(int, values)
    if x < 0 or y < 0 or width <= 0 or height <= 0 or x + width > bounds[0] or y + height > bounds[1]:
        raise ValueError("The pixel box must fit inside the image.")
    return x, y, width, height


def prepare(source, output, crop=None, regions=()):
    if output.suffix.lower() != ".png":
        raise ValueError("Choose a .png output file.")
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original)
        crop_x, crop_y, width, height = checked_box(crop or (0, 0, *image.size), image.size)
        if min(width, height) < 240 or width * height > 16_000_000:
            raise ValueError("Keep at least 240 pixels per side and at most 16 megapixels.")
        annotations = []
        for label, *values in regions:
            x, y, w, h = checked_box(values, image.size)
            x, y, w, h = checked_box((x - crop_x, y - crop_y, w, h), (width, height))
            if w * h > 0.75 * width * height:
                raise ValueError("A region must isolate a component.")
            annotations.append(dict(element=label, x=x / width, y=y / height, width=w / width, height=h / height))
        cropped = image.crop((crop_x, crop_y, crop_x + width, crop_y + height))
        pixels = cropped.convert("RGBA" if "A" in cropped.getbands() or "transparency" in cropped.info else "RGB")
        pixels.info.clear()
        buffer = io.BytesIO()
        pixels.save(buffer, "PNG", optimize=True)
    if buffer.tell() > 10 * 1024 * 1024:
        raise ValueError("The PNG exceeds the 10 MiB upload limit.")
    with output.open("xb") as file:
        file.write(buffer.getbuffer())
    return dict(file=str(output), width=width, height=height, regions=annotations)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--crop", nargs=4, metavar=("X", "Y", "WIDTH", "HEIGHT"), help="Crop in source pixels")
    parser.add_argument("--region", action="append", nargs=5, default=[], metavar=("LABEL", "X", "Y", "WIDTH", "HEIGHT"),
                        help="Annotate a component in source pixels, after EXIF orientation")
    args = parser.parse_args()
    try:
        print(json.dumps(prepare(args.source, args.output, args.crop, args.region), indent=2))
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
