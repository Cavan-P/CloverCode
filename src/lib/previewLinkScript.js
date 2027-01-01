export const previewLinkScript = `document.addEventListener('click', function (event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('download')) return;
  var target = link.getAttribute('target');
  var href = link.getAttribute('href').trim();
  var isWebLink = /^https?:\\/\\//i.test(href) || href.startsWith('//');
  var isCloverCode =
    isWebLink &&
    (link.origin === new URL(document.baseURI).origin ||
      link.hostname.toLowerCase() === 'clovercode.org' ||
      link.hostname.toLowerCase().endsWith('.clovercode.org'));
  if (target && target.toLowerCase() !== '_self') {
    if (
      isWebLink &&
      !isCloverCode &&
      !window.confirm("You're leaving this site and going to:\\n\\n" + link.href)
    )
      event.preventDefault();
    return;
  }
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
    var destination = document.getElementById(fragment) || document.getElementsByName(fragment)[0];
    console.log('anchor', fragment, !!destination, document.documentElement.scrollHeight, window.innerHeight);
    if (destination)
      window.scrollTo(0, destination.getBoundingClientRect().top + window.scrollY);
    return;
    
  }
  if (!isWebLink) return;
  event.preventDefault();
  if (
    !isCloverCode &&
    !window.confirm("You're leaving this site and going to:\\n\\n" + link.href)
  )
    return;
  window.open(link.href, '_blank', 'noopener');
});`;
