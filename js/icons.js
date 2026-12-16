/* Chess Academy icon system - inline SVG, sprite-free, no external requests.
 *
 * General icons are adapted from Lucide (ISC License, Copyright (c) Lucide
 * Contributors; portions derived from Feather, MIT License). Path data was
 * adapted and simplified for small sizes; see assets/icons/LICENSE-ICONS.md.
 * Chess pieces, mascots and the logo are original artwork for this project,
 * drawn as simplified Staunton-style silhouettes.
 *
 * API:
 *   Icons.icon(name, opts)   -> inline <svg> string (24x24 viewBox,
 *                               stroke 2, round caps/joins, currentColor)
 *     opts.size        number (px) | CSS length string | class-name string
 *     opts.className   extra class(es)        (aliases: class, cls)
 *     opts.filled      true -> genuinely filled variant (fill currentColor)
 *     opts.duotone     true -> soft filled wash under the strokes; with
 *                      filled, adds detail strokes in --icon-knockout
 *     opts.strokeWidth number (default 2)
 *     opts.label       accessible name; without it the svg is aria-hidden
 *   Icons.tile(name, toneClass, opts) -> duotone icon inside a span tile
 *   Icons.mascot(kind, className)     -> coach | pawn | queen | rook
 *   Icons.logo(className)             -> knight in a gold rounded square
 *   Icons.has(name), Icons.names(), Icons.version
 *
 * Node/filled names resolve to filled bases: target-node, crown-node,
 * trophy-node, book-node, puzzle-node, star-filled, check-filled.
 * Unknown names return a neutral placeholder instead of throwing.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var uid = 0;

  /* ---- Stroke icon inners (24x24 grid, stroke inherited from <svg>) ---- */
  var P = {
    'home': '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22v-8h6v8"/>',
    'route': '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    'map': '<path d="M14.1 5.6 9 3 3.7 5.3a1 1 0 0 0-.7 1v13.4c0 .7.7 1.2 1.4.9L9 18.7l5.1 2.6 5.3-2.3a1 1 0 0 0 .6-1V4.6c0-.7-.7-1.2-1.4-.9z"/><path d="M9 3v15.7M15 6.4v15.7"/>',
    'book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'graduation-cap': '<path d="M2.5 9.5 12 4l9.5 5.5L12 15z"/><path d="M6.5 11.8V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.2"/><path d="M21.5 9.5V15"/>',
    'puzzle': '<path d="M19.44 7.85c-.05.32.06.65.29.88l1.57 1.57c.47.47.7 1.08.7 1.7s-.23 1.23-.7 1.7l-1.61 1.61a.98.98 0 0 1-.84.28c-.47-.07-.8-.48-.97-.93a2.5 2.5 0 1 0-3.21 3.21c.45.17.85.5.92.97a.98.98 0 0 1-.27.84l-1.61 1.61a2.4 2.4 0 0 1-1.71.71 2.4 2.4 0 0 1-1.7-.71L8.73 18.3a1.03 1.03 0 0 0-.88-.29c-.49.07-.84.5-1.02.97a2.5 2.5 0 1 1-3.24-3.24c.47-.18.9-.53.97-1.02a1.03 1.03 0 0 0-.29-.88L2.7 12.27A2.4 2.4 0 0 1 2 10.56c0-.62.23-1.23.7-1.7l1.53-1.53a1.1 1.1 0 0 1 .92-.3c.51.08.88.53 1.07 1.01a2.5 2.5 0 1 0 3.26-3.26c-.48-.2-.93-.56-1.01-1.07a1.1 1.1 0 0 1 .3-.92L10.3 1.26A2.4 2.4 0 0 1 12 .55c.62 0 1.23.23 1.7.7l1.57 1.57c.23.23.56.34.88.29.49-.07.84-.5 1.02-.97a2.5 2.5 0 1 1 3.24 3.24c-.47.18-.9.53-.97 1.02z"/>',
    'play': '<path d="M6 4.5v15l13-7.5z"/>',
    'pause': '<path d="M8 5v14M16 5v14"/>',
    'copy': '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'swords': '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/><path d="M14.5 17.5 21 11V3h-8l-3.5 3.5"/><path d="m5 14 4 4M7 17l-3 3M3 19l2 2"/>',
    'flag': '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    'chart': '<path d="M3 3v18h18"/><path d="M8 17v-6M13 17V7M18 17v-9"/>',
    'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'more': '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    'star': '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    'gem': '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
    'shield': '<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/>',
    'trophy': '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    'crown': '<path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-1.8 9H4.8z"/><path d="M5 20.5h14"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'x': '<path d="M18 6 6 18M6 6l12 12"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'settings': '<path d="M10.28 5.11L10.57 2.41A9.7 9.7 0 0 1 13.43 2.41L13.72 5.11A7.1 7.1 0 0 1 15.66 5.91L17.77 4.2A9.7 9.7 0 0 1 19.8 6.23L18.09 8.34A7.1 7.1 0 0 1 18.89 10.28L21.59 10.57A9.7 9.7 0 0 1 21.59 13.43L18.89 13.72A7.1 7.1 0 0 1 18.09 15.66L19.8 17.77A9.7 9.7 0 0 1 17.77 19.8L15.66 18.09A7.1 7.1 0 0 1 13.72 18.89L13.43 21.59A9.7 9.7 0 0 1 10.57 21.59L10.28 18.89A7.1 7.1 0 0 1 8.34 18.09L6.23 19.8A9.7 9.7 0 0 1 4.2 17.77L5.91 15.66A7.1 7.1 0 0 1 5.11 13.72L2.41 13.43A9.7 9.7 0 0 1 2.41 10.57L5.11 10.28A7.1 7.1 0 0 1 5.91 8.34L4.2 6.23A9.7 9.7 0 0 1 6.23 4.2L8.34 5.91A7.1 7.1 0 0 1 10.28 5.11Z"/><circle cx="12" cy="12" r="3.2"/>',
    'volume': '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.6 5.4a9 9 0 0 1 0 13.2"/>',
    'volume-x': '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    'eye': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.7 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.2 17.2 0 0 1-2.2 3.1M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
    'cube': '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    'grid': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    'refresh': '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    'undo': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    'swap': '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    'clock': '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
    'calendar': '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'medal': '<circle cx="12" cy="14" r="5"/><path d="M8.5 10 5 3h5l2 4 2-4h5l-3.5 7"/><path d="m12 11.4.9 1.9 2.1.3-1.5 1.5.3 2.1-1.8-1-1.8 1 .3-2.1L9 13.6l2.1-.3z" stroke-width="1.3"/>',
    'award': '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/>',
    'sparkles': '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/><path d="M5 16l.7 1.8L7.5 18.5l-1.8.7L5 21l-.7-1.8L2.5 18.5l1.8-.7z"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    'search': '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    'sliders': '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M2 14h4M10 8h4M18 16h4"/>',
    'lightbulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'rotate': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'lock-open': '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/><circle cx="12" cy="16.5" r="1.2" fill="currentColor" stroke="none"/>',
    'target': '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    'brain': '<path d="M12 5a3 3 0 0 0-3-2.5A3.5 3.5 0 0 0 5.5 6c-1.2.6-2 1.8-2 3.2 0 .9.3 1.7.9 2.3-.5.6-.8 1.4-.8 2.2 0 1.9 1.5 3.4 3.4 3.4.4 0 .8-.1 1.1-.2.4 1 1.4 1.7 2.5 1.7.5 0 1-.1 1.4-.4z"/><path d="M12 5a3 3 0 0 1 3-2.5A3.5 3.5 0 0 1 18.5 6c1.2.6 2 1.8 2 3.2 0 .9-.3 1.7-.9 2.3.5.6.8 1.4.8 2.2 0 1.9-1.5 3.4-3.4 3.4-.4 0-.8-.1-1.1-.2-.4 1-1.4 1.7-2.5 1.7-.5 0-1-.1-1.4-.4z"/><path d="M8 9.5c.8-.3 1.7 0 2 .8M16 9.5c-.8-.3-1.7 0-2 .8M8.5 14c.7.4 1.6.3 2.2-.3M15.5 14c-.7.4-1.6.3-2.2-.3" stroke-width="1.4"/>',
    'calculator': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6.5h8"/><circle cx="8.2" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.2" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.2" cy="19" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="19" r="1.1" fill="currentColor" stroke="none"/>',
    'compass': '<circle cx="12" cy="12" r="9.5"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    'lightning': '<path d="M13 2 3 14h7l-1 8 10-12h-7z"/>',
    'message': '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/>',
    'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
    'layers': '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    'library': '<path d="M4 4v16"/><path d="M8 6v14"/><path d="M12 4v16"/><path d="m16 5 4.5 14.5"/>',
    /* Chess pieces: simplified Staunton silhouettes (original paths). */
    'pawn': '<circle cx="12" cy="6.6" r="2.9"/><path d="M8.7 9.2c1 .8 5.6.8 6.6 0" stroke-width="1.4"/><path d="M9 10.6h6M9.8 10.6 8.4 17h7.2l-1.4-6.4M6.2 17h11.6v3H6.2z"/>',
    'knight': '<path d="M11.7 5.3c5.6.5 8.8 4.3 8.5 15.5H8c0-4.8 5.3-3.5 4.3-11.2-1.1-.9-1.7-2.4-1.6-4.3z"/><path d="M12.8 9.6c.2 1.6-3 3.9-4.3 4.8-1.6 1.1-1.5 2.3-2.7 2.1-.6-.5.8-1.6 0-1.6-.5 0 .1.7-.5 1.1-.5 0-2.1.5-2.1.5s-.5-1.3.5-1.9c1.1-.5 1.9-1.3 2.1-2.1"/><path d="M14.5 7.5c2.2 1.8 3.4 4.6 3.6 8.5" stroke-width="1.4"/><circle cx="12.2" cy="8" r=".7" fill="currentColor" stroke="none"/><path d="M4.6 20.9h14.8v1.7H4.6z"/>',
    'rook': '<path d="M6 3.8h2.8v2.2h1.9V3.8h2.6v2.2h1.9V3.8H18v5H6z"/><path d="M8.4 8.8l.6 6.7h6l.6-6.7M6.6 15.5h10.8M5.8 15.5h12.4v5H5.8zM5.8 18h12.4"/>',
    'bishop': '<circle cx="12" cy="4" r="1.2"/><path d="M12 5.6c2.7 1.9 4.1 4.4 4.1 7 0 2.1-1 3.5-2.5 4.3H10.4C8.9 16.1 7.9 14.7 7.9 12.6c0-2.6 1.4-5.1 4.1-7z"/><path d="M10.2 9l3.6 3.6"/><path d="M8.8 16.9h6.4l.8 2.1H8zM6.6 19h10.8v2.2H6.6z"/>',
    'queen': '<circle cx="5" cy="6" r="1.2"/><circle cx="12" cy="4.2" r="1.2"/><circle cx="19" cy="6" r="1.2"/><path d="M5 7.2 8.2 10.2 12 5.6l3.8 4.6L19 7.2l-1.4 7H6.4z"/><path d="M8.6 11.4l1.4 1.8M15.4 11.4 14 13.2M12 10.6v2.6" stroke-width="1.4"/><path d="M7 14.2h10l.9 3.1H6.1zM5.9 18.1h12.2v2.6H5.9z"/>',
    'king': '<path d="M12 2.8v5.4M9.4 5.4h5.2"/><path d="M5.8 8.6c2 1.5 4 2.3 6.2 2.3s4.2-.8 6.2-2.3l-1 5.6H6.8z"/><path d="M8.6 11.6c2.2 1.1 4.6 1.1 6.8 0" stroke-width="1.4"/><path d="M7.3 14.2h9.4l.8 3.1H6.5zM5.9 18.1h12.2v2.6H5.9z"/>',
    'castle': '<path d="M12 6V3.2"/><path d="M12 3.2l3.2 1.1L12 5.4"/><path d="M4 20.6V11.4h1.9V8.6h2.5v2.8h1.7V6h3.8v5.4h1.7V8.6h2.5v2.8H20v9.2"/><path d="M9.9 20.6v-3a2.1 2.1 0 0 1 4.2 0v3"/><path d="M3 20.6h18"/><circle cx="7" cy="14.2" r=".7" fill="currentColor" stroke="none"/><circle cx="17" cy="14.2" r=".7" fill="currentColor" stroke="none"/>'
  };

  /* ---- Filled inners: rendered with fill=currentColor, stroke=none.
   * Details (eyes, slits, gates, stars) are evenodd holes so they read
   * on any background. Icons without an entry fall back to a filled
   * rendering of their stroke inner. ---- */
  var F = {
    'star': '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    'check': '<path d="M20.3 5.3a1.6 1.6 0 0 0-2.2 0L9 14.4l-3.1-3.1a1.6 1.6 0 1 0-2.2 2.2l4.2 4.2a1.6 1.6 0 0 0 2.2 0l10.2-10.2a1.6 1.6 0 0 0 0-2.2z"/>',
    'target': '<path fill-rule="evenodd" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3.2a5.8 5.8 0 1 1 0 11.6 5.8 5.8 0 0 1 0-11.6zm0 3a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/>',
    'crown': '<path fill-rule="evenodd" d="M3 7.5 7.6 11 12 4.8 16.4 11 21 7.5l-1.7 9.2H4.7zM8 12.6a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8zM12 11.8a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8zM16 12.6a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8z"/><path d="M5 19h14v2H5z"/>',
    'trophy': '<path fill-rule="evenodd" d="M6 3h12v6a6 6 0 0 1-12 0zM12 5.2l1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6L11 7.2z"/><path d="M6.4 4.2H4a3.6 3.6 0 0 0 2.6 6.1V8.5a1.9 1.9 0 0 1-1.2-2.6h1zM17.6 4.2H20a3.6 3.6 0 0 1-2.6 6.1V8.5a1.9 1.9 0 0 0 1.2-2.6h-1z"/><path d="M10.8 14.6h2.4V18h-2.4zM7 18h10v2.6H7z"/>',
    'book': '<path fill-rule="evenodd" d="M7 3h13v18H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 7.6h8v1.8H9zM9 11.2h8V13H9zM9 14.8h5v1.8H9z"/>',
    'puzzle': '<path d="M19.44 7.85c-.05.32.06.65.29.88l1.57 1.57c.47.47.7 1.08.7 1.7s-.23 1.23-.7 1.7l-1.61 1.61a.98.98 0 0 1-.84.28c-.47-.07-.8-.48-.97-.93a2.5 2.5 0 1 0-3.21 3.21c.45.17.85.5.92.97a.98.98 0 0 1-.27.84l-1.61 1.61a2.4 2.4 0 0 1-1.71.71 2.4 2.4 0 0 1-1.7-.71L8.73 18.3a1.03 1.03 0 0 0-.88-.29c-.49.07-.84.5-1.02.97a2.5 2.5 0 1 1-3.24-3.24c.47-.18.9-.53.97-1.02a1.03 1.03 0 0 0-.29-.88L2.7 12.27A2.4 2.4 0 0 1 2 10.56c0-.62.23-1.23.7-1.7l1.53-1.53a1.1 1.1 0 0 1 .92-.3c.51.08.88.53 1.07 1.01a2.5 2.5 0 1 0 3.26-3.26c-.48-.2-.93-.56-1.01-1.07a1.1 1.1 0 0 1 .3-.92L10.3 1.26A2.4 2.4 0 0 1 12 .55c.62 0 1.23.23 1.7.7l1.57 1.57c.23.23.56.34.88.29.49-.07.84-.5 1.02-.97a2.5 2.5 0 1 1 3.24 3.24c-.47.18-.9.53-.97 1.02z"/>',
    'play': '<path d="M7 4.8v14.4c0 .8.9 1.3 1.6.9l11-7.2c.6-.4.6-1.4 0-1.8l-11-7.2c-.7-.4-1.6.1-1.6.9z"/>',
    'pause': '<path d="M7 5a1 1 0 0 1 1 1v12a1 1 0 0 1-2 0V6a1 1 0 0 1 1-1zm10 0a1 1 0 0 1 1 1v12a1 1 0 0 1-2 0V6a1 1 0 0 1 1-1z"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
    'shield': '<path fill-rule="evenodd" d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10zm-1.2-6.2 4.7-4.7-1.4-1.4-3.3 3.3-1.4-1.4L8 13z"/>',
    'gem': '<path d="M6 3h12l4 6-10 12L2 9z"/>',
    'flag': '<path d="M5 21.5a1 1 0 0 1-2 0v-19a1 1 0 0 1 2 0z"/><path d="M5 4c2.5-1 4.5 1 7 1s4-1.2 6-1v9c-2 .2-3.5 1.2-6 1.2S7.5 13 5 14z"/>',
    'lightning': '<path d="M13 2 3 14h7l-1 8 10-12h-7z"/>',
    'home': '<path fill-rule="evenodd" d="M12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5zM9.5 15h5v7h-5z"/>',
    'pawn': '<circle cx="12" cy="6.6" r="2.9"/><path d="M8.8 10.6h6.4l1.4 6.6H7.4z"/><path d="M6.2 18h11.6v2.7H6.2z"/>',
    'knight': '<path fill-rule="evenodd" d="M11.7 5.3c5.6.5 8.8 4.3 8.5 15.5H8c0-4.8 5.3-3.5 4.3-11.2-1.1-.9-1.7-2.4-1.6-4.3zM12.2 7.3a.7.7 0 1 0 0 1.4.7.7 0 1 0 0-1.4z"/><path d="M12.8 9.6c.2 1.6-3 3.9-4.3 4.8-1.6 1.1-1.5 2.3-2.7 2.1-.6-.5.8-1.6 0-1.6-.5 0 .1.7-.5 1.1-.5 0-2.1.5-2.1.5s-.5-1.3.5-1.9c1.1-.5 1.9-1.3 2.1-2.1z"/><path d="M4.6 20.9h14.8v1.7H4.6z"/>',
    'rook': '<path d="M6 3.8h2.8v2.2h1.9V3.8h2.6v2.2h1.9V3.8H18v5H6z"/><path d="M8.4 9.6h7.2l.7 6H7.7z"/><path d="M5.8 16.4h12.4v4.3H5.8z"/>',
    'bishop': '<circle cx="12" cy="4" r="1.2"/><path fill-rule="evenodd" d="M12 5.6c2.7 1.9 4.1 4.4 4.1 7 0 2.1-1 3.5-2.5 4.3H10.4C8.9 16.1 7.9 14.7 7.9 12.6c0-2.6 1.4-5.1 4.1-7zM10.1 8.7l4.3 4.3-1.4 1.4-4.3-4.3z"/><path d="M8.6 17.6h6.8l.7 1.9H7.9z"/><path d="M6.6 20.2h10.8v1.9H6.6z"/>',
    'queen': '<circle cx="5" cy="6" r="1.2"/><circle cx="12" cy="4.2" r="1.2"/><circle cx="19" cy="6" r="1.2"/><path fill-rule="evenodd" d="M5 7.2 8.2 10.2 12 5.6l3.8 4.6L19 7.2l-1.4 7H6.4zM8 12.6a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8zM12 11.8a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8zM16 12.6a.9.9 0 1 0 0 1.8.9.9 0 1 0 0-1.8z"/><path d="M7 15h10l.9 2.6H6.1z"/><path d="M5.9 18.4h12.2v2.2H5.9z"/>',
    'king': '<path d="M11 2.6h2v2.2h2.2v2H13v2.2h-2V6.8H8.8v-2H11z"/><path fill-rule="evenodd" d="M5.8 8.6c2 1.5 4 2.3 6.2 2.3s4.2-.8 6.2-2.3l-1 5.6H6.8zM8.6 11.2c2.2 1.1 4.6 1.1 6.8 0l.4 1.4c-2.4 1.3-5.2 1.3-7.6 0z"/><path d="M7.3 15h9.4l.8 2.6H6.5z"/><path d="M5.9 18.4h12.2v2.2H5.9z"/>',
    'castle': '<path d="M11.4 6V2.8h1.2V6z"/><path d="M12.6 2.8l3.4 1.2-3.4 1.2z"/><path fill-rule="evenodd" d="M4 20.6V11.4h1.9V8.6h2.5v2.8h1.7V6h3.8v5.4h1.7V8.6h2.5v2.8H20v9.2zM9.9 20.6v-3a2.1 2.1 0 0 1 4.2 0v3zM7 13.4a.8.8 0 1 0 0 1.6.8.8 0 1 0 0-1.6zM17 13.4a.8.8 0 1 0 0 1.6.8.8 0 1 0 0-1.6z"/>'
  };

  var ALIAS = {
    'analysis': 'chart', 'bar-chart': 'chart', 'zap': 'lightning',
    'ellipsis': 'more', 'box': 'cube', 'message-circle': 'message',
    'graduation': 'graduation-cap', 'lock': 'lock-open'
  };

  var FALLBACK = '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cleanClass(s) {
    return String(s == null ? '' : s).replace(/[^\w\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function resolve(name) {
    var n = String(name == null ? '' : name).trim().toLowerCase();
    var filled = false;
    if (ALIAS[n]) n = ALIAS[n];
    if (/-node$/.test(n)) { filled = true; n = n.slice(0, -5); }
    if (/-filled$/.test(n)) { filled = true; n = n.slice(0, -7); }
    if (ALIAS[n]) n = ALIAS[n];
    return { name: n, filled: filled };
  }
  function sizeParts(opts) {
    var size = (opts.size == null ? 24 : opts.size);
    var extra = '';
    var w, h;
    if (typeof size === 'number') { w = h = size; }
    else if (typeof size === 'string' && /^[\d.]+(px|em|rem|%)?$/.test(size.trim())) { w = h = size.trim(); }
    else if (typeof size === 'string') { extra = size; w = h = 24; }
    else { w = h = 24; }
    if (opts.width != null) w = opts.width;
    if (opts.height != null) h = opts.height;
    return { w: w, h: h, extra: extra };
  }
  function a11y(opts) {
    var label = opts.label || opts.title;
    if (label) return ' role="img" aria-label="' + esc(label) + '"';
    return ' aria-hidden="true" focusable="false"';
  }

  function icon(name, opts) {
    opts = opts || {};
    var r = resolve(name);
    var key = r.name;
    var known = Object.prototype.hasOwnProperty.call(P, key);
    var inner = known ? P[key] : FALLBACK;
    var filled = (opts.filled != null ? !!opts.filled : r.filled);
    var duotone = !!opts.duotone;
    var sw = (opts.strokeWidth != null ? opts.strokeWidth : (opts.stroke != null ? opts.stroke : 2));
    var sp = sizeParts(opts);
    var cls = cleanClass('icon icon-' + (known ? key : 'fallback') +
      (filled ? ' icon-filled' : '') + (duotone ? ' icon-duotone' : '') +
      ' ' + sp.extra + ' ' + (opts.className || opts['class'] || opts.cls || ''));
    var body, paint;
    if (filled) {
      if (F[key]) {
        body = F[key];
        paint = 'fill="currentColor" stroke="none"';
        if (duotone && known) {
          body += '<g fill="none" style="stroke:var(--icon-knockout,transparent)" stroke-width="1.3" opacity="0.85">' + inner + '</g>';
        }
      } else {
        body = inner;
        paint = 'fill="currentColor" stroke="currentColor" stroke-width="1.4"';
      }
    } else {
      paint = 'fill="none" stroke="currentColor" stroke-width="' + esc(sw) + '"';
      body = duotone
        ? '<g fill="currentColor" stroke="none" opacity="0.16">' + inner + '</g>' + inner
        : inner;
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + esc(sp.w) +
      '" height="' + esc(sp.h) + '" ' + paint +
      ' stroke-linecap="round" stroke-linejoin="round" class="' + cls + '"' +
      a11y(opts) + '>' + body + '</svg>';
  }

  function tile(name, toneClass, opts) {
    if (toneClass && typeof toneClass === 'object') { opts = toneClass; toneClass = ''; }
    opts = opts || {};
    var cls = cleanClass('icon-tile ' + (toneClass || opts.tone || ''));
    var inner = icon(name, {
      size: opts.size == null ? 22 : opts.size,
      className: opts.className || '',
      filled: opts.filled, duotone: opts.duotone == null ? true : opts.duotone,
      strokeWidth: opts.strokeWidth, label: opts.label
    });
    return '<span class="' + cls + '"' + (opts.label ? '' : ' aria-hidden="true"') +
      ' data-icon="' + esc(resolve(name).name) + '">' + inner + '</span>';
  }

  /* ---- Mascots: flat two-tone characters, app palette
   * (surfaces #123025, gold #d9a441 / #f0c56a, cream #f3ead8). ---- */
  var MASCOTS = {
    'coach':
      '<path d="M22 26l2.2 5.8L30 34l-5.8 2.2L22 42l-2.2-5.8L14 34l5.8-2.2z" fill="#d9a441"/>' +
      '<path d="M100 56l1.6 4.4L106 62l-4.4 1.6L100 68l-1.6-4.4L94 62l4.4-1.6z" fill="#f0c56a"/>' +
      '<path d="M56 26 60 12l8 10c-4 3-8 4-12 4z" fill="#f3ead8"/>' +
      '<path d="M60 22l2-6 4 5c-2 1-4 1-6 1z" fill="#d9a441"/>' +
      '<path d="M40 98V80c0-13 5-23 14-31l-5-13c-1-4 2-7 6-6l4 1-2-7c-1-3 2-5 5-4l9 5c13 8 21 21 22 38l1 9c0 3-2 5-5 5H76v21z" fill="#f3ead8"/>' +
      '<path d="M84 40c6 7 9 16 9 28l1 9c0 3-2 5-5 5h-6c2-14 2-28 1-42z" fill="#e7d7b4"/>' +
      '<path d="M66 18c8 3 14 9 18 17-3 1-4 3-4 6 3 2 5 5 6 9-3 1-4 3-4 6 3 3 4 7 4 11-4 0-7-2-9-5-2-4-3-9-3-14 0-10-3-20-8-30z" fill="#2a6b4f"/>' +
      '<path d="M74 34c3 2 5 5 6 9M76 48c3 2 5 5 6 9" fill="none" stroke="#1d4a36" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M54 54c-7 0-13 4-15 10-1 5 2 9 7 10l9 1c4 0 7-3 7-7V60c0-3-3-6-8-6z" fill="#f3ead8"/>' +
      '<circle cx="46" cy="64" r="1.8" fill="#123025"/>' +
      '<path d="M42 71c3 3 8 4 12 2" fill="none" stroke="#123025" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="64" cy="48" r="7" fill="#ffffff"/>' +
      '<circle cx="62" cy="49" r="3.4" fill="#123025"/>' +
      '<circle cx="63" cy="47.5" r="1.2" fill="#ffffff"/>' +
      '<path d="M57 39c4-2 9-2 13 0" fill="none" stroke="#123025" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="56" cy="64" rx="5" ry="3.5" fill="#e9b44c" opacity="0.55"/>' +
      '<path d="M48 30c6 4 20 4 26 0l-2 7c-6 3-16 3-22 0z" fill="#2a6b4f"/>' +
      '<polygon points="34,24 70,13 94,25 58,36" fill="#1d4a36" stroke="#f0c56a" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="64" cy="24" r="2.4" fill="#d9a441"/>' +
      '<path d="M94 25v12" stroke="#d9a441" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="94" cy="40" r="3.2" fill="#d9a441"/>' +
      '<path d="M60 84l-9-5v10zM60 84l9-5v10z" fill="#d9a441"/>' +
      '<circle cx="60" cy="84" r="2.6" fill="#b9852f"/>' +
      '<rect x="30" y="98" width="60" height="8" rx="4" fill="#d9a441"/>' +
      '<rect x="37" y="106" width="46" height="6" rx="3" fill="#b9852f"/>' +
      '<path d="M60 99l.9 1.9 2.1.3-1.5 1.5.3 2.1-1.8-1-1.8 1 .3-2.1-1.5-1.5 2.1-.3z" fill="#123025"/>',
    'pawn':
      '<path d="M94 24l1.6 4.4L100 30l-4.4 1.6L94 36l-1.6-4.4L88 30l4.4-1.6z" fill="#f0c56a"/>' +
      '<circle cx="24" cy="80" r="2.5" fill="#d9a441"/>' +
      '<path d="M42 74c-8-2-13-8-14-16" fill="none" stroke="#1d4a36" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="28" cy="56" r="4.5" fill="#f3ead8"/>' +
      '<path d="M78 74c7 1 11 5 13 11" fill="none" stroke="#1d4a36" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="92" cy="87" r="4.5" fill="#f3ead8"/>' +
      '<path d="M45 67h30l6 23H39z" fill="#1d4a36"/>' +
      '<ellipse cx="60" cy="80" rx="10" ry="8" fill="#f3ead8"/>' +
      '<circle cx="60" cy="74" r="1.8" fill="#d9a441"/><circle cx="60" cy="82" r="1.8" fill="#d9a441"/>' +
      '<rect x="39" y="58" width="42" height="9" rx="4.5" fill="#d9a441"/>' +
      '<rect x="42" y="63.5" width="36" height="3" fill="#b9852f"/>' +
      '<circle cx="60" cy="40" r="20" fill="#f3ead8"/>' +
      '<path d="M68 23a20 20 0 0 1 0 34 16 16 0 0 0 0-34z" fill="#e7d7b4"/>' +
      '<circle cx="53" cy="40" r="3" fill="#123025"/><circle cx="67" cy="40" r="3" fill="#123025"/>' +
      '<circle cx="54" cy="39" r="1" fill="#ffffff"/><circle cx="68" cy="39" r="1" fill="#ffffff"/>' +
      '<path d="M54 47c3 3 9 3 12 0" fill="none" stroke="#123025" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="48" cy="47" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<ellipse cx="72" cy="47" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<path d="M60 21c0-5 1-8 3-11" fill="none" stroke="#2a6b4f" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M63 9c-5-4-11-4-15 0 4 4 10 4 15 0z" fill="#3fa46a"/>' +
      '<path d="M63 9c2-6 7-9 12-9 0 6-4 10-12 9z" fill="#2a6b4f"/>' +
      '<rect x="33" y="90" width="54" height="8" rx="4" fill="#d9a441"/>' +
      '<rect x="39" y="98" width="42" height="6" rx="3" fill="#b9852f"/>',
    'queen':
      '<path d="M20 30l1.6 4.4L26 36l-4.4 1.6L20 42l-1.6-4.4L14 36l4.4-1.6z" fill="#d9a441"/>' +
      '<path d="M100 58l1.6 4.4L106 64l-4.4 1.6L100 70l-1.6-4.4L94 64l4.4-1.6z" fill="#f0c56a"/>' +
      '<path d="M44 78c-8-3-12-9-13-17" fill="none" stroke="#123025" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="31" cy="59" r="4.5" fill="#f3ead8"/>' +
      '<path d="M76 78c7 2 11 6 13 12" fill="none" stroke="#123025" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="90" cy="92" r="4.5" fill="#f3ead8"/>' +
      '<path d="M47 76h26l9 22H38z" fill="#123025"/>' +
      '<path d="M60 76h13l9 22H60z" fill="#1d4a36"/>' +
      '<path d="M43.5 84h33l1.2 4H42.3z" fill="#d9a441"/>' +
      '<path d="M38 52c0-16 9-26 22-26s22 10 22 26c0 10-3 18-8 24H46c-5-6-8-14-8-24z" fill="#a87c22"/>' +
      '<ellipse cx="60" cy="54" rx="17" ry="19" fill="#f3ead8"/>' +
      '<path d="M43 50c2-10 9-16 17-16s15 6 17 16c-5-4-10-6-17-6s-12 2-17 6z" fill="#a87c22"/>' +
      '<circle cx="53" cy="55" r="2.8" fill="#123025"/><circle cx="67" cy="55" r="2.8" fill="#123025"/>' +
      '<circle cx="54" cy="54" r=".9" fill="#ffffff"/><circle cx="68" cy="54" r=".9" fill="#ffffff"/>' +
      '<path d="M49 52l-2.5-1.5M71 52l2.5-1.5" stroke="#123025" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M55 63c3 2.5 7 2.5 10 0" fill="none" stroke="#123025" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="49" cy="62" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<ellipse cx="71" cy="62" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<path d="M42 34l5-13 7 9 6-14 6 14 7-9 5 13-2.5 7h-31z" fill="#d9a441"/>' +
      '<path d="M60 16l6 14 7-9 5 13-2.5 7H60z" fill="#b9852f" opacity="0.55"/>' +
      '<circle cx="48" cy="35" r="2.6" fill="#2a6b4f"/><circle cx="72" cy="35" r="2.6" fill="#2a6b4f"/>' +
      '<circle cx="60" cy="32" r="3" fill="#3fa46a"/>' +
      '<rect x="44.5" y="39" width="31" height="3.5" fill="#b9852f"/>' +
      '<path d="M50 76c6 3 14 3 20 0l-2 5c-5 2-11 2-16 0z" fill="#f3ead8"/>' +
      '<path d="M52 74c5 3 11 3 16 0" fill="none" stroke="#d9a441" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="60" cy="78" r="3" fill="#3fa46a"/>' +
      '<rect x="34" y="98" width="52" height="8" rx="4" fill="#d9a441"/>' +
      '<rect x="40" y="106" width="40" height="6" rx="3" fill="#b9852f"/>',
    'rook':
      '<path d="M22 24l1.6 4.4L28 30l-4.4 1.6L22 36l-1.6-4.4L16 30l4.4-1.6z" fill="#f0c56a"/>' +
      '<path d="M38 76c-7-2-11-7-12-14" fill="none" stroke="#1d4a36" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="26" cy="60" r="4.5" fill="#f3ead8"/>' +
      '<path d="M82 76c7 2 11 6 13 12" fill="none" stroke="#1d4a36" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="96" cy="90" r="4.5" fill="#f3ead8"/>' +
      '<path d="M37 36h10v-9h9v9h8v-9h9v9h10v58H37z" fill="#f3ead8"/>' +
      '<path d="M73 27h10v67H73z" fill="#e7d7b4"/>' +
      '<rect x="37" y="27" width="10" height="4" fill="#d9a441"/>' +
      '<rect x="56" y="27" width="8" height="4" fill="#d9a441"/>' +
      '<rect x="73" y="27" width="10" height="4" fill="#d9a441"/>' +
      '<path d="M37 40h46v4H37z" fill="#d9a441"/>' +
      '<path d="M60 27V16" stroke="#123025" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M60 16l9 3-9 3z" fill="#3fa46a"/>' +
      '<circle cx="52" cy="58" r="3" fill="#123025"/><circle cx="68" cy="58" r="3" fill="#123025"/>' +
      '<circle cx="53" cy="57" r="1" fill="#ffffff"/><circle cx="69" cy="57" r="1" fill="#ffffff"/>' +
      '<path d="M54 66c3.5 3 8.5 3 12 0" fill="none" stroke="#123025" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="47" cy="65" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<ellipse cx="73" cy="65" rx="4" ry="2.8" fill="#e9b44c" opacity="0.5"/>' +
      '<path d="M42 50h8M70 50h8M42 74h7M71 74h7" stroke="#d8c9a3" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M51 94V82a9 9 0 0 1 18 0v12" fill="none" stroke="#d9a441" stroke-width="2.5"/>' +
      '<path d="M53 94V82a7 7 0 0 1 14 0v12z" fill="#123025"/>' +
      '<circle cx="63.5" cy="88" r="1.6" fill="#d9a441"/>' +
      '<rect x="31" y="94" width="58" height="8" rx="4" fill="#d9a441"/>' +
      '<rect x="37" y="102" width="46" height="6" rx="3" fill="#b9852f"/>'
  };

  function mascot(kind, cls) {
    var opts = (cls && typeof cls === 'object') ? cls : { className: cls };
    var k = String(kind || 'coach').toLowerCase();
    if (!MASCOTS[k]) k = 'coach';
    var size = (opts.size == null ? 120 : opts.size);
    var className = cleanClass('mascot mascot-' + k + ' ' + (opts.className || ''));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="' + esc(size) +
      '" height="' + esc(size) + '" class="' + className + '" aria-hidden="true" focusable="false">' +
      MASCOTS[k] + '</svg>';
  }

  function logo(cls) {
    var opts = (cls && typeof cls === 'object') ? cls : { className: cls };
    var size = (opts.size == null ? 64 : opts.size);
    var className = cleanClass('logo ' + (opts.className || ''));
    var g = 'lg' + (++uid);
    var c = 'lc' + uid;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="' + esc(size) +
      '" height="' + esc(size) + '" class="' + className + '" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#f0c56a"/><stop offset="0.55" stop-color="#d9a441"/>' +
      '<stop offset="1" stop-color="#a87c22"/></linearGradient>' +
      '<clipPath id="' + c + '"><rect x="2" y="2" width="60" height="60" rx="16"/></clipPath></defs>' +
      '<rect x="2" y="2" width="60" height="60" rx="16" fill="url(#' + g + ')"/>' +
      '<g clip-path="url(#' + c + ')">' +
      '<rect x="40" y="8" width="16" height="16" fill="#ffffff" opacity="0.14"/>' +
      '<rect x="8" y="40" width="16" height="16" fill="#ffffff" opacity="0.10"/>' +
      '<ellipse cx="22" cy="13" rx="17" ry="8" fill="#ffffff" opacity="0.12"/></g>' +
      '<g transform="translate(12 10) scale(1.6)" fill="#123025">' + F.knight + '</g></svg>';
  }

  function has(name) {
    return Object.prototype.hasOwnProperty.call(P, resolve(name).name);
  }
  function names() {
    return Object.keys(P).concat(['analysis', 'target-node', 'crown-node',
      'trophy-node', 'book-node', 'puzzle-node', 'star-filled', 'check-filled']);
  }

  var Icons = {
    version: VERSION, icon: icon, tile: tile, mascot: mascot, logo: logo,
    has: has, names: names, aliases: ALIAS
  };
  global.Icons = Icons;
  if (typeof module !== 'undefined' && module.exports) module.exports = Icons;
})(typeof window !== 'undefined' ? window : globalThis);
