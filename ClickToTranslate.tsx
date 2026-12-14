import React, { useEffect, useState } from 'react';
import { Volume2, Languages } from 'lucide-react';
import { lookupArmenian } from './grammarAndConvData';
import { speakSpanish } from './audioAndUtils';

interface ClickToTranslateProps {
  spanish: string;
  armenian?: string;
  className?: string;
  as?: 'span' | 'p' | 'div';
  showSpeakButton?: boolean;
  defaultOpen?: boolean;
  inline?: boolean;
  /** When true, each Spanish word in a sentence can also be clicked individually */
  interactiveWords?: boolean;
}

/**
 * Wraps any Spanish word, question, sentence, definition, or rule so clicking it
 * immediately reveals its Eastern Armenian translation.
 */
export const ClickToTranslate: React.FC<ClickToTranslateProps> = ({
  spanish,
  armenian,
  className = '',
  as = 'span',
  showSpeakButton = false,
  defaultOpen = false,
  inline = false,
  interactiveWords = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [selectedWord, setSelectedWord] = useState<{ es: string; hy: string } | null>(null);
  const translated = lookupArmenian(spanish, armenian);

  useEffect(() => {
    setOpen(defaultOpen);
    setSelectedWord(null);
  }, [spanish, defaultOpen]);

  const Tag = as;

  const handleWordClick = (e: React.MouseEvent, token: string) => {
    e.stopPropagation();
    const cleaned = token.replace(/[¡!¿?.,:;()"]/g, '').trim();
    if (!cleaned || cleaned === '___') {
      setSelectedWord(null);
      setOpen((prev) => !prev);
      return;
    }
    const wordHy = lookupArmenian(cleaned);
    if (open && selectedWord?.es === cleaned) {
      setSelectedWord(null);
      setOpen(false);
    } else {
      setSelectedWord({ es: cleaned, hy: wordHy });
      setOpen(true);
    }
  };

  return (
    <Tag className={`${inline ? 'inline-block' : 'block'} ${className}`}>
      {interactiveWords ? (
        <span className="inline">
          {spanish.split(/(\s+)/).map((part, idx) => {
            if (/^\s+$/.test(part)) return <React.Fragment key={idx}>{part}</React.Fragment>;
            if (part === '___') {
              return (
                <span
                  key={idx}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => handleWordClick(e, part)}
                  title="Haz clic para ver la traducción al armenio oriental"
                  className="inline-block px-2 mx-0.5 rounded bg-amber-500/20 border-b-2 border-amber-400 text-amber-300 font-bold cursor-pointer hover:bg-amber-500/30 transition-colors"
                >
                  ___
                </span>
              );
            }
            const cleanedPart = part.replace(/[¡!¿?.,:;()"]/g, '').trim();
            const isSelected = open && selectedWord?.es === cleanedPart;
            return (
              <span
                key={idx}
                role="button"
                tabIndex={0}
                onClick={(e) => handleWordClick(e, part)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleWordClick(e as unknown as React.MouseEvent, part);
                  }
                }}
                title="Haz clic para ver la traducción al armenio oriental"
                className={`cursor-pointer underline decoration-dotted underline-offset-4 transition-colors rounded-sm px-0.5 ${
                  isSelected
                    ? 'text-amber-300 decoration-amber-400 bg-amber-500/15'
                    : 'decoration-amber-400/35 hover:decoration-amber-400 hover:text-amber-300'
                }`}
              >
                {part}
              </span>
            );
          })}
        </span>
      ) : (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              setOpen((prev) => !prev);
            }
          }}
          title="Haz clic para ver la traducción al armenio oriental"
          className={`cursor-pointer underline decoration-dotted underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
            open
              ? 'text-amber-300 decoration-amber-400'
              : 'decoration-amber-400/30 hover:decoration-amber-400 hover:text-amber-300'
          }`}
        >
          {spanish}
        </span>
      )}

      {showSpeakButton && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            speakSpanish(spanish.replace(/___/g, ''));
          }}
          aria-label={`Escuchar ${spanish}`}
          className="ml-2 inline-flex items-center justify-center p-1 text-zinc-400 hover:text-amber-400 transition-colors align-middle rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
        </button>
      )}

      {open && (
        <span
          className={`${
            inline ? 'ml-2 inline-flex' : 'mt-2 flex'
          } flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-normal text-amber-200/95 bg-zinc-900/95 border border-amber-500/45 px-3 py-1.5 rounded-lg shadow-lg`}
        >
          <Languages className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          {selectedWord && (
            <span className="text-orange-300 font-bold">
              {selectedWord.es} → {selectedWord.hy}
              {translated !== selectedWord.hy ? ' ·' : ''}
            </span>
          )}
          {(!selectedWord || translated !== selectedWord.hy) && (
            <span>{translated}</span>
          )}
        </span>
      )}
    </Tag>
  );
};
