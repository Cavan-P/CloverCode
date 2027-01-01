export const previewLinkScript = `document.addEventListener('click', function (event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('download')) return;
  var target = link.getAttribute('target');
  if (target && target.toLowerCase() !== '_self') return;
  var href = link.getAttribute('href').trim();
  if (href.charAt(0) === '#') {
    event.preventDefault();
    var fragment = href.slice(1);
    if (!fragment) {
      window.location.hash = '';
      window.scrollTo(0, 0);
      return;
    }
    try {
      fragment = decodeURIComponent(fragment);
    } catch {
      fragment = href.slice(1);
    }
    window.location.hash = fragment;
    var destination = document.getElementById(fragment) ||
      document.getElementsByName(fragment)[0];
    if (destination) destination.scrollIntoView();
    return;
  }
  if (!/^https?:\\/\\//i.test(href)) return;
  event.preventDefault();
  window.open(link.href, '_blank', 'noopener');
});`;
