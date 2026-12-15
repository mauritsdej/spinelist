import { mapGoogleBooks, mapOpenLibrary, mergeBookData } from './book-data';

const ISBN = '9789023466796';

describe('mapGoogleBooks', () => {
  it('leest het eerste item', () => {
    const d = mapGoogleBooks({
      totalItems: 1,
      items: [
        {
          volumeInfo: {
            title: 'De avonden',
            authors: ['Gerard Reve'],
            publishedDate: '1947-10-01',
            imageLinks: { thumbnail: 'http://books.google.com/x.jpg' },
          },
        },
      ],
    });
    expect(d).toEqual({
      title: 'De avonden',
      authors: ['Gerard Reve'],
      publishedYear: 1947,
      coverUrl: 'https://books.google.com/x.jpg',
    });
  });

  it('neemt ondertitel en uitgever mee', () => {
    const d = mapGoogleBooks({
      items: [{ volumeInfo: { title: 'T', subtitle: 'S', publisher: 'P', authors: ['A'] } }],
    });
    expect(d).toEqual({ title: 'T', subtitle: 'S', publisher: 'P', authors: ['A'] });
  });

  it('geeft null zonder items', () => expect(mapGoogleBooks({ totalItems: 0 })).toBeNull());

  it('geeft null zonder titel', () =>
    expect(mapGoogleBooks({ items: [{ volumeInfo: { authors: ['X'] } }] })).toBeNull());

  it('geeft null bij onverwachte vorm', () => {
    expect(mapGoogleBooks(null)).toBeNull();
    expect(mapGoogleBooks('onzin')).toBeNull();
    expect(mapGoogleBooks({ items: 'x' })).toBeNull();
  });

  it('laat lege en niet-string auteurs weg', () => {
    const d = mapGoogleBooks({ items: [{ volumeInfo: { title: 'T', authors: ['', 'A', 3] } }] });
    expect(d).toEqual({ title: 'T', authors: ['A'] });
  });
});

describe('mapOpenLibrary', () => {
  it('haalt jaar uit vrije datum', () => {
    const d = mapOpenLibrary(
      {
        [`ISBN:${ISBN}`]: {
          title: 'T',
          authors: [{ name: 'A' }],
          publishers: [{ name: 'P' }],
          publish_date: 'May 2019',
          cover: { medium: 'https://covers.openlibrary.org/b/id/1-M.jpg' },
        },
      },
      ISBN,
    );
    expect(d).toEqual({
      title: 'T',
      authors: ['A'],
      publisher: 'P',
      publishedYear: 2019,
      coverUrl: 'https://covers.openlibrary.org/b/id/1-M.jpg',
    });
  });

  it('maakt een http-omslag https', () => {
    const d = mapOpenLibrary(
      { [`ISBN:${ISBN}`]: { title: 'T', cover: { medium: 'http://covers.openlibrary.org/x.jpg' } } },
      ISBN,
    );
    expect(d?.coverUrl).toBe('https://covers.openlibrary.org/x.jpg');
  });

  it('geeft null bij leeg object', () => expect(mapOpenLibrary({}, ISBN)).toBeNull());

  it('geeft null bij een andere ISBN-sleutel', () =>
    expect(mapOpenLibrary({ 'ISBN:9780306406157': { title: 'T' } }, ISBN)).toBeNull());
});

describe('mergeBookData', () => {
  it('Google wint per veld, Open Library vult aan', () => {
    const r = mergeBookData({ title: 'G', authors: [] }, { title: 'O', authors: ['A'], publisher: 'P' });
    expect(r).toEqual({ data: { title: 'G', authors: ['A'], publisher: 'P' }, source: 'beide' });
  });

  it('neemt de Google-omslag als die er is', () => {
    const r = mergeBookData(
      { title: 'G', authors: [], coverUrl: 'https://g/x.jpg' },
      { title: 'O', authors: [], coverUrl: 'https://o/x.jpg' },
    );
    expect(r?.data.coverUrl).toBe('https://g/x.jpg');
  });

  it('met alleen Open Library', () =>
    expect(mergeBookData(null, { title: 'O', authors: [] })).toEqual({
      data: { title: 'O', authors: [] },
      source: 'openlibrary',
    }));

  it('met alleen Google Books', () =>
    expect(mergeBookData({ title: 'G', authors: [] }, null)?.source).toBe('googlebooks'));

  it('met geen bron', () => expect(mergeBookData(null, null)).toBeNull());
});
