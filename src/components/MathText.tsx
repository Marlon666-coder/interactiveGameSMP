import { Fragment, memo } from 'react';
import { parseMarkup, toPlain, type MathNode } from '@/math/markup';

function Nodes({ nodes }: { nodes: MathNode[] }) {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return <Fragment key={i}>{n.v}</Fragment>;
      case 'var':
        return <i key={i}>{n.v}</i>;
      case 'sup':
        return (
          <sup key={i} className="relative -top-[0.42em] ml-px align-baseline text-[0.68em] leading-none">
            <Nodes nodes={n.c} />
          </sup>
        );
      case 'sub':
        return (
          <sub key={i} className="relative top-[0.22em] align-baseline text-[0.68em] leading-none">
            <Nodes nodes={n.c} />
          </sub>
        );
      case 'frac':
        return (
          <span key={i} className="mx-[0.12em] inline-flex flex-col items-center align-middle text-[0.88em] leading-[1.18]">
            <span className="px-[0.22em] pb-[0.05em]">
              <Nodes nodes={n.n} />
            </span>
            <span className="w-full border-t-[1.5px] border-current px-[0.22em] pt-[0.05em] text-center">
              <Nodes nodes={n.d} />
            </span>
          </span>
        );
      case 'sqrt':
        return (
          <span key={i} className="inline-flex items-stretch align-middle leading-[1.15]">
            {n.index && <span className="-mr-[0.3em] self-start text-[0.58em]">{n.index}</span>}
            <svg viewBox="0 0 10 20" preserveAspectRatio="none" className="-mr-px w-[0.52em]" aria-hidden>
              <path d="M0 12.500 2.200 11 5 18.500 9.600 0.700H10" fill="none" stroke="currentColor" strokeWidth="1.500" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="akar-isi">
              <Nodes nodes={n.c} />
            </span>
          </span>
        );
      case 'vec':
        return (
          <span key={i} className="mx-[0.1em] inline-flex items-stretch align-middle leading-[1.15]">
            <Paren />
            <span className="flex flex-col items-center px-[0.1em]">
              <span>
                <Nodes nodes={n.a} />
              </span>
              <span>
                <Nodes nodes={n.b} />
              </span>
            </span>
            <Paren flip />
          </span>
        );
    }
  });
}
const Paren = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 6 30" preserveAspectRatio="none" className="w-[0.34em]" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden>
    <path d="M5 0.500C1 8 1 22 5 29.500" fill="none" stroke="currentColor" strokeWidth="1.500" vectorEffect="non-scaling-stroke" />
  </svg>
);

/** Teks soal dengan notasi matematika. Pembaca layar mendapat versi teks biasa. */
export const MathText = memo(function MathText({ children, className }: { children: string; className?: string }) {
  const segments = parseMarkup(children);
  if (!segments.some((s) => s.t === 'math')) {
    return (
      <span className={className}>
        {segments.map((s, i) => (s.t === 'plain' && s.bold ? <strong key={i}>{s.v}</strong> : <Fragment key={i}>{s.t === 'plain' ? s.v : ''}</Fragment>))}
      </span>
    );
  }
  return (
    <span className={className}>
      <span className="sr-only">{toPlain(children)}</span>
      <span aria-hidden>
        {segments.map((s, i) =>
          s.t === 'math' ? (
            <span key={i} className="rumus">
              <Nodes nodes={s.nodes} />
            </span>
          ) : s.bold ? (
            <strong key={i}>{s.v}</strong>
          ) : (
            <Fragment key={i}>{s.v}</Fragment>
          ),
        )}
      </span>
    </span>
  );
});
