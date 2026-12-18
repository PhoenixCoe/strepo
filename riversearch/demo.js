// Sample results for looking at the design (?demo). Not real search results.
window.RS_DEMO = function (q, tab) {
  var k = q.toLowerCase();
  if (k === 'error') throw new Error('demo error');
  if (k === 'empty') return { results: [], images: [] };
  if (tab === 'images') {
    var tints = ['#D3E9FA', '#C9E1F3', '#B7DCF7', '#E3F1FC'], sizes = [[400, 300], [300, 400], [480, 300], [400, 400], [360, 300]];
    var imgs = [];
    for (var i = 1; i <= 14; i++) {
      var s = sizes[i % sizes.length], c = tints[i % tints.length];
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s[0] + ' ' + s[1] + '"><rect width="100%" height="100%" fill="' + c + '"/><text x="50%" y="50%" fill="#4B667A" font-family="sans-serif" font-size="22" text-anchor="middle" dominant-baseline="middle">Sample image ' + i + '</text></svg>';
      imgs.push({
        title: ['Sample image title', 'A longer sample image title that wraps onto a second line', 'Another sample', 'Sample picture for ' + q][i % 4],
        thumb: 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27'),
        url: 'https://example.' + ['com', 'org', 'net'][i % 3] + '/pictures/' + i
      });
    }
    return { images: imgs };
  }
  var t = [
    ['Sample result one', 'example.com/guide/start', 'This is sample text that stands where the short description of a page would be. It runs for about two lines so the card shows how a normal result looks in the list.'],
    ['A much longer sample title that keeps going so it has to wrap onto a second line on a phone', 'example.org/articles/2026/long-title', 'Short sample description.'],
    ['Sample result three', 'example.net', 'Sample description with a few more words in it, so that the card is a little taller than the one before it and the spacing between cards can be checked.'],
    ['Sample result four', 'www.example.com/a/very/long/path/that/goes/on/and/on/and/on/page.html', 'Sample description. A web address like the one above can be very long, and it must never push the card wider than the screen.'],
    ['Sample result five', 'example.org/notes', 'Sample description for the fifth result in the list.'],
    ['Sample result six', 'example.com/help', 'Sample description for the sixth result in the list. It is a bit longer than some of the others, to show a third line of text in a card when the screen is narrow.'],
    ['Sample result seven', 'example.net/docs/intro', 'Sample description for the seventh result.'],
    ['Sample result eight', 'example.org', 'Sample description for the eighth result in the list.']
  ];
  return { results: t.map(function (r) { return { title: r[0], url: 'https://' + r[1], snippet: r[2] }; }) };
};
