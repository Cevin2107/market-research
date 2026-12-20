const paths={
  database:'M4 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0 M4 6v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  province:'M3 7l7-4 6 3 5-2v14l-5 3-7-3-6 3zM9 4v14m7-12v15',
  wards:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  roads:'M7 3 3 21M17 3l4 18M12 3v3m0 5v3m0 5v2',
  poi:'M19 10q0 4-7 12Q5 14 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  population:'M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20v-2a6.5 5 0 0 1 13 0v2M16 4a3.5 3.5 0 0 1 0 7m2 3q4 1 4 6',
  companies:'M4 21V3h11v18M15 10h5v11M2 21h20M8 7h3m-3 4h3m-3 4h3',
  x:'M6 6l12 12M18 6 6 18',home:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.5',
  right:'M9 6l6 6-6 6',table:'M3 4h18v16H3ZM3 10h18M3 15h18M10 10v10',
  route:'M9 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 19h7a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7',
  swap:'M7 4v16m0 0-4-4m4 4 4-4M17 20V4m0 0-4 4m4-4 4 4',
  arrow:'M5 12h14m-6-6 6 6-6 6',prev:'M15 6l-6 6 6 6',external:'M13 4h7v7M20 4 10 14M10 5H4v15h15v-6',
  mapoff:'M3 3l18 18M4 9v11l6-3 5 2m5-4V4l-5 3-5-3m5 3v3m-5 2v5',
  book:'M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1v14'
};
export const icon = id => '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
