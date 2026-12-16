document.addEventListener("DOMContentLoaded", () => {
  if (location.origin !== 'https://ntustray.github.io') return;
  const measurementId = 'G-RGBJR3XSSC';
  window.MRConsent.mountSite("parallel-parking-lab", measurementId, startAnalytics);

  // Native modal dialogs make the rest of the document inert, even at a higher z-index.
  const notice = document.querySelector('[data-mr-consent="parallel-parking-lab"]');
  if (notice) {
    const dialogs = Array.from(document.querySelectorAll('dialog'));
    const placeNotice = () => {
      const target = dialogs.find(dialog => dialog.matches(':modal')) || document.body;
      if (notice.parentElement === target) return;
      // Startup can finish while preferences are already open. Moving a modal
      // out of the DOM drops it from the top layer, so restore it above setup.
      const preferences = notice.shadowRoot?.querySelector('dialog[open]');
      preferences?.close();
      target.append(notice);
      preferences?.showModal();
    };
    const observer = new MutationObserver(placeNotice);
    for (const dialog of dialogs) observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    placeNotice();
  }

  function startAnalytics() {
    const path = '/parallel-parking-lab/';
    const origin = 'https://ntustray.github.io';
    const { search, hash, pathname } = location;
    if (
      location.origin !== origin ||
      pathname !== path ||
      search ||
      hash ||
      navigator.doNotTrack === '1' ||
      ('globalPrivacyControl' in navigator &&
        navigator.globalPrivacyControl === true) ||
      document.getElementById('site-analytics-tag')
    ) {
      return;
    }

    const page = { page_location: origin + path, page_referrer: '' };
    const dataLayer = [];
    Object.assign(window, { dataLayer });
    function gtag(..._parameters) {
      dataLayer.push(arguments);
    }

    gtag('js', new Date());
    gtag('config', measurementId, {
      ...page,
      send_page_view: false,
      cookie_path: path,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    gtag('event', 'page_view', { ...page, send_to: measurementId });

    const script = document.createElement('script');
    script.id = 'site-analytics-tag';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }
}, { once: true });
