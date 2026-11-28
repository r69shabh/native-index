import type { CSSProperties } from 'react';

type IconProps = { size?: number; fill?: string };

function symbol(codepoint: number) {
  return function MaterialSymbol({ size, fill }: IconProps) {
    const style = { '--symbol-size': size ? size + 'px' : undefined } as CSSProperties;
    return <span className="icon-symbol" aria-hidden="true" data-filled={fill === "currentColor" || undefined} style={style}>{String.fromCodePoint(codepoint)}</span>;
  };
}

export const Grid2X2 = symbol(0xe9b0);
export const Images = symbol(0xe413);
export const Route = symbol(0xeacd);
export const Component = symbol(0xe1bd);
export const Search = symbol(0xef7a);
export const Bookmark = symbol(0xe8e7);
export const SlidersHorizontal = symbol(0xe429);
export const Layers3 = symbol(0xe53b);
export const Smartphone = symbol(0xe7ba);
export const Settings = symbol(0xe8b8);
export const Person = symbol(0xf20b);
export const Coffee = symbol(0xefef);
export const Terminal = symbol(0xeb8e);
export const Mail = symbol(0xe159);
export const ArrowOut = symbol(0xf1e1);
export const Back = symbol(0xe5c4);
export const Close = symbol(0xe5cd);
export const Add = symbol(0xe145);
export const Check = symbol(0xe668);
export const Copy = symbol(0xe14d);
export const SignOut = symbol(0xe9ba);
export const Link = symbol(0xe250);
export const Sun = symbol(0xe518);
export const Moon = symbol(0xe51c);
export const Monitor = symbol(0xef5b);
export const Git = symbol(0xe86f);
export const Download = symbol(0xf090);
export const Folder = symbol(0xe2c7);
export const Info = symbol(0xe88e);
export const ArrowRight = symbol(0xe5c8);
