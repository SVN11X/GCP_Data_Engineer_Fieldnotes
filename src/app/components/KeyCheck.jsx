import React from 'react';

/* Shows the official pages that support a confirmed imported answer. */
export function KeyCheck({ check, lang }) {
  if (check?.verdict !== 'confirmed') return null;
  const isEs = lang === 'es';
  return (
    <div className="text-xs">
      <strong>
        {isEs ? `Respuesta comparada con la documentación oficial el ${check.checkedOn}:` : `Answer compared with the official documentation on ${check.checkedOn}:`}
      </strong>
      <ul className="mt-1 space-y-1">
        {check.evidence.map(url => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer" className="break-all underline underline-offset-2">
              {url.replace(/^https:\/\//, '')}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
