/* Design system case study — interactive component browser and token explorer.
   Content is rebuilt in English from the original Figma documentation. */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ── Icons ─────────────────────────────────────────────── */
  const svg = (d, extra = '') =>
    `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const ICON = {
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    alert: svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
    info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
    chevL: svg('<path d="m15 18-6-6 6-6"/>'),
    chevR: svg('<path d="m9 18 6-6-6-6"/>'),
  };

  /* ── Demo builders (the live component previews) ───────── */
  const pager = (pages, current, { prevOff = false, nextOff = false, mark = false, extraCurrent = [] } = {}) => {
    const items = pages.map(p => {
      if (p === '…') return `<span class="pg__gap"${mark ? ' data-part="4"' : ''}>…</span>`;
      const on = p === current || extraCurrent.includes(p);
      return `<button type="button" class="pg__page${on ? ' is-current' : ''}" tabindex="-1"${on && mark ? ' data-part="2"' : ''}>${p}</button>`;
    });
    if (mark) {
      // Wrap the plain "next pages" in a group so the anatomy can point at them.
      const nextGroup = pages
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p !== current && p !== '…')
        .map(({ i }) => items[i]);
      const head = items[pages.indexOf(current)];
      const gap = items[pages.indexOf('…')];
      return `<div class="pg" aria-hidden="true">
        <button type="button" class="pg__nav${prevOff ? ' is-off' : ''}" tabindex="-1" data-part="1" style="--b-top:auto;--b-bottom:-12px;--b-right:auto;--b-left:6px">${ICON.chevL}</button>
        ${head}
        <span class="pg__group" data-part="3" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)">${nextGroup.slice(0, 3).join('')}</span>
        ${gap}${nextGroup[3] || ''}
        <button type="button" class="pg__nav${nextOff ? ' is-off' : ''}" tabindex="-1">${ICON.chevR}</button>
      </div>`;
    }
    return `<div class="pg" aria-hidden="true">
      <button type="button" class="pg__nav${prevOff ? ' is-off' : ''}" tabindex="-1">${ICON.chevL}</button>
      ${items.join('')}
      <button type="button" class="pg__nav${nextOff ? ' is-off' : ''}" tabindex="-1">${ICON.chevR}</button>
    </div>`;
  };

  const crumbs = (items, { mark = false, custom } = {}) => {
    const sep = (i) => `<span class="bc__sep"${mark && i === 0 ? ' data-part="3" style="--b-top:auto;--b-bottom:-12px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''}>/</span>`;
    const parts = items.map((it, i) => {
      const last = i === items.length - 1;
      const attrs = mark
        ? last ? ' data-part="4"' : it === '…' ? ' data-part="2" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : i === 0 ? ' data-part="1" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''
        : '';
      const cls = last ? 'bc__item is-current' : 'bc__item';
      const style = custom && last ? ` style="${custom}"` : '';
      return `${i ? sep(i - 1) : ''}<span class="${cls}"${attrs}${style}>${it}</span>`;
    });
    return `<nav class="bc" aria-hidden="true">${parts.join('')}</nav>`;
  };

  const modal = ({ off = false, mark = false } = {}) => `
    <div class="mdl${off ? ' is-off' : ''}" aria-hidden="true"${mark ? ' data-part="4" style="--b-top:-12px;--b-right:-12px"' : ''}>
      <div class="mdl__head"${mark ? ' data-part="1" style="--b-top:calc(50% - 10px);--b-right:auto;--b-left:-34px"' : ''}>
        <strong>New campaign</strong><span class="mdl__x">${ICON.x}</span>
      </div>
      <div class="mdl__tabs"><span>Briefing</span><span class="is-on">Access</span></div>
      <div class="mdl__body"${mark ? ' data-part="2" style="--b-top:calc(50% - 10px);--b-right:auto;--b-left:-34px"' : ''}>
        <b>Audience</b>
        <small>Who will receive the campaign?</small>
        <label><i class="mdl__radio is-on"></i>All users</label>
        <label><i class="mdl__radio"></i>Segment by groups</label>
      </div>
      <div class="mdl__foot"${mark ? ' data-part="3" style="--b-top:calc(50% - 10px);--b-bottom:auto;--b-right:-34px"' : ''}>
        <span class="btn-s btn-s--ghost">Cancel</span><span class="btn-s">Create campaign</span>
      </div>
    </div>`;

  const spinner = ({ mark = false, off = false } = {}) => `
    <div class="spn${off ? ' is-off' : ''}" role="img" aria-label="Loading">
      <i class="spn__track"${mark ? ' data-part="1" style="--b-top:calc(50% - 10px);--b-right:auto;--b-left:-30px"' : ''}></i>
      <span class="spn__wrap"${mark ? ' data-part="2" style="--b-top:auto;--b-bottom:-6px;--b-right:-30px"' : ''}><i class="spn__seg"></i></span>
    </div>`;

  const spinnerGrid = () => `
    <div class="spn-grid" aria-hidden="true">
      ${Array.from({ length: 6 }, () => `<div class="spn-grid__cell">${spinner()}</div>`).join('')}
    </div>`;

  const TOAST = {
    success: { label: 'Success', icon: ICON.check, text: 'File uploaded successfully.' },
    error: { label: 'Error', icon: ICON.alert, text: 'Failed to save the file.' },
    neutral: { label: 'Neutral', icon: ICON.info, text: 'Update completed.' },
  };
  const toast = (type, { text, icon = true, close = true, mark = false, long = false } = {}) => `
    <div class="toast toast--${type}${long ? ' toast--long' : ''}" aria-hidden="true"${mark ? ' data-part="4" style="--b-top:auto;--b-bottom:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''}>
      ${icon ? `<span class="toast__icon"${mark ? ' data-part="1" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''}>${TOAST[type].icon}</span>` : ''}
      <span class="toast__msg"${mark ? ' data-part="2" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''}>${text || TOAST[type].text}</span>
      ${close ? `<span class="toast__x"${mark ? ' data-part="3" style="--b-top:-14px;--b-right:-10px"' : ''}>${ICON.x}</span>` : ''}
    </div>`;

  const BANNER = {
    neutral: { label: 'Neutral', text: 'Update available for download.' },
    red: { label: 'Red', text: 'Low storage space.' },
    blue: { label: 'Blue', text: 'Tip: you can drag items to organise them.' },
    grey: { label: 'Grey', text: 'You have pending items to review.' },
  };
  const banner = (type, { text, actions = true, close = true, mark = false } = {}) => `
    <div class="bnr bnr--${type}" aria-hidden="true">
      <span class="bnr__body"${mark ? ' data-part="1" style="--b-top:-14px;--b-right:auto;--b-left:20px"' : ''}>${text || BANNER[type].text}</span>
      ${actions ? `<span class="bnr__actions"${mark ? ' data-part="2" style="--b-top:-14px;--b-right:auto;--b-left:calc(50% - 10px)"' : ''}><span class="btn-s btn-s--ghost">Dismiss</span><span class="btn-s">Review</span></span>` : ''}
      ${close ? `<span class="bnr__x"${mark ? ' data-part="3" style="--b-top:-14px;--b-right:-10px"' : ''}>${ICON.x}</span>` : ''}
    </div>`;

  /* ── Component documentation ───────────────────────────── */
  const COMPONENTS = [
    {
      id: 'breadcrumbs', name: 'Breadcrumbs', group: 'Navigation & structure',
      overview: 'The breadcrumb is an interface component that shows the user’s navigation hierarchy within a site or app. It helps users understand where they are in a system and return easily to previous levels.',
      use: [
        ['Deep hierarchies', 'When the module has a clear, deep hierarchy, such as folder organisation within Materials.'],
        ['Quick return', 'To make going back to previous levels fast, without needing “back” buttons.'],
      ],
      avoid: [
        ['Linear flows', 'In systems with a linear flow, where the breadcrumb adds no value, such as a multi-step form.'],
        ['Flat navigation', 'When the module has flat navigation, such as the Editor.'],
      ],
      hero: () => crumbs(['All materials', '…', 'Institutional', 'Winter']),
      anatomy: {
        demo: () => crumbs(['Materials', '…', 'Institutional', 'Summer'], { mark: true }),
        parts: [
          ['Interactive navigation', 'Items that represent previous levels in the hierarchy. They are clickable.'],
          ['Truncated items', 'Indicates there are more levels in the hierarchy, hidden to save space.'],
          ['Separators', 'The visual element between breadcrumb items, used to separate navigation levels.'],
          ['Current item', 'Represents the current navigation state. It is not clickable.'],
        ],
      },
      a11y: [
        ["Landmark and current page", "Wrap the trail in a nav labelled “Breadcrumb”. Mark the current item with aria-current=\"page\", and don’t rely on colour alone to show it (WCAG 1.4.1)."],
        ["The truncated “…”", "If it hides levels it must be a real button with a name like “Show hidden levels”, not decoration (4.1.2). Focus order follows the visual order (2.4.3)."],
        ["Separators are decoration", "Hide them from assistive tech so VoiceOver doesn’t read “slash” between every link. Link text needs 4.5:1 contrast (1.4.3)."],
      ],
      practices: [
        { kind: 'do', demo: () => crumbs(['Materials', '…', 'Institutional', 'Summer']), text: 'Use breadcrumbs for hierarchical or multi-layer modules.' },
        { kind: 'dont', demo: () => crumbs(['Home', 'Projects', 'Reports', 'Settings']), text: 'Don’t use breadcrumbs as a substitute for main navigation menus.' },
        { kind: 'do', demo: () => crumbs(['Materials', '…', 'Institutional', 'Summer']), text: 'Keep labels short and clear. Avoid long text.' },
        { kind: 'dont', demo: () => crumbs(['Materials', '…', `${ICON.pen} Institutional`, 'Summer']), text: 'Don’t overload the breadcrumb with irrelevant or decorative information.' },
        { kind: 'do', demo: () => crumbs(['Materials', '…', 'Institutional', 'Summer']), text: 'Visually highlight the item that matches the current page.' },
        { kind: 'dont', demo: () => crumbs(['Materials', '…', 'Institutional', 'Summer'], { custom: 'color:#12a150;font-family:Georgia,serif' }), text: 'Don’t use fonts or colours outside the established type standards.' },
      ],
    },
    {
      id: 'pagination', name: 'Pagination', group: 'Navigation & structure',
      overview: 'Pagination is used to split and navigate large sets of data or content into smaller, more manageable parts, such as pages. It lets users move between pages of information intuitively and efficiently.',
      use: [
        ['Large data sets', 'Use pagination for interfaces that show lists, tables or grids with many items.'],
        ['Performance', 'Ideal for reducing the initial data load and improving interface performance.'],
        ['Visual clarity', 'Instead of infinite scroll, pagination gives explicit control over page navigation.'],
      ],
      avoid: [
        ['Few items', 'Interfaces with few items (for example, fewer than 10), where there is no need to divide content into pages.'],
        ['Infinite scroll', 'When infinite scroll is better suited to the user experience.'],
      ],
      hero: 'pagination',
      anatomy: {
        demo: () => pager([1, 2, 3, 4, '…', 10], 1, { prevOff: true, mark: true }),
        parts: [
          ['Previous / next buttons', 'Move the user to the immediately previous or next page. Disabled when the user is on the first or last page.'],
          ['Current page', 'Visually highlighted, for example with a background colour and contrasting text. Shows where the user is right now.'],
          ['Next pages', 'Shown by default and clickable, so users can navigate directly.'],
          ['Ellipsis (“…”)', 'Indicates there are additional pages not shown in the current range. Simplifies the interface in sets with many pages.'],
        ],
      },
      a11y: [
        ["Names that make sense out of context", "“Page 3”, “Next page”, “Previous page”, never just “3” or an arrow. The current page carries aria-current=\"page\" and a non-colour cue (1.4.1, 4.1.2)."],
        ["Disabled Previous and Next", "Decide on purpose: a disabled button leaves the tab order, aria-disabled keeps it announced. The disabled style may be dimmed, but should stay readable."],
        ["Target size", "Each control needs at least 24 × 24 px, with spacing between them (2.5.8). Tap targets on mobile should be larger."],
      ],
      practices: [
        { kind: 'do', demo: () => pager([1, 2, 3, 4, '…', 10], 10, { nextOff: true }), text: 'Disable the previous and next buttons when they don’t apply.' },
        { kind: 'dont', demo: () => pager([1, 2, 3, 4, '…', 10], 1, { extraCurrent: [3], prevOff: true }), text: 'Don’t indicate two pages at the same time.' },
        { kind: 'dont', wide: true, demo: () => pager([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 3, { prevOff: false }), text: 'Don’t show all pages at once in very large sets.' },
      ],
    },
    {
      id: 'modal', name: 'Modal', group: 'User feedback',
      overview: 'The modal is an interface component used to show information, capture user actions or run specific interactions without leaving the current page. It appears as a floating window over the main content, which makes it ideal for temporary, contextual interactions.',
      use: [
        ['Temporary interactions', 'Use a modal for quick tasks, such as capturing information, showing confirmations or presenting additional content.'],
        ['User focus', 'Ideal when you need to focus the user’s attention on a specific action without distractions.'],
        ['Actions without navigation', 'Useful for contextual actions that don’t need a transition to another page.'],
      ],
      avoid: [
        ['Long content', 'To show very long content or full navigations. In that case, prefer a new page.'],
        ['Non-critical messages', 'When the action or message isn’t critical and can be shown inline in the interface.'],
      ],
      hero: () => modal(),
      anatomy: {
        demo: () => modal({ mark: true }),
        parts: [
          ['Modal header', 'The title defines the modal’s purpose clearly and directly. An optional close icon at the top right lets users close it quickly.'],
          ['Body', 'The main area, containing the content: text, forms or detailed information.'],
          ['Footer (optional)', 'Action buttons such as “Cancel”, “Save” or “Continue”. The primary button is the main action and is usually highlighted. The secondary button handles complementary actions.'],
          ['Dimensions', 'Modals have width limits in four sizes: LG, MD, S and XS. Refine and test which format fits your content best.'],
        ],
      },
      a11y: [
        ["Role and name", "role=\"dialog\", aria-modal=\"true\", labelled by its title, so VoiceOver announces “Dialog” and what it is for (4.1.2)."],
        ["Focus in, trapped, returned", "Move focus into the modal on open, keep Tab inside it, close on Esc, and return focus to the trigger (2.1.1, 2.1.2, 2.4.3). Everything behind it becomes inert."],
        ["Small screens", "On a 320 px viewport the content must scroll inside the modal without losing the close button (1.4.10). The close icon needs the name “Close”."],
      ],
      practices: [
        { kind: 'do', demo: () => modal(), text: 'Use titles that clearly describe the modal’s purpose.' },
        { kind: 'dont', demo: () => modal({ off: true }), text: 'Don’t change the modal’s colours, text or width.' },
      ],
      style: [
        ['Typography and colours', 'The title should be visually highlighted, for example with a larger or bolder font. Footer buttons should use colours consistent with the design system to tell primary and secondary actions apart.'],
        ['Spacing and layout', 'Keep adequate margins between the content, header and footer. Make sure the content inside the modal is well aligned and doesn’t exceed the modal’s limits.'],
      ],
    },
    {
      id: 'spinner', name: 'Spinner', group: 'User feedback',
      overview: 'The spinner is a visual component used to show that an action or process is in progress. It gives the user visual feedback that the system is loading or processing information. Spinners are generally circular and animated, conveying dynamism and continuity.',
      use: [
        ['Short loading actions', 'When a load or process takes only a few seconds.'],
        ['Asynchronous operations', 'Ideal for visual feedback while the system works in the background, such as submitting forms or searching data.'],
        ['Waiting screen', 'In loads that block the whole interface, the spinner can be centred to show progress.'],
      ],
      avoid: [
        ['Long loads', 'For long loads without an additional progress indicator, such as a percentage or progress bar.'],
        ['Text is clearer', 'In cases where textual feedback would be more appropriate, such as “Saving…”.'],
      ],
      hero: () => `<div class="stage-chip">${spinner()}</div>`,
      anatomy: {
        demo: () => spinner({ mark: true }),
        parts: [
          ['Circular structure', 'The spinner is built from a background circle.'],
          ['Highlighted segment', 'The part of the circle that is highlighted and moves in a circular way, signalling continuous movement.'],
        ],
      },
      a11y: [
        ["Say that it’s loading", "A spinner is a picture. Pair it with a visually hidden “Loading…” in a status region, and set aria-busy on the area that is updating (4.1.3)."],
        ["Motion", "Honour prefers-reduced-motion with a slower or static version, and never flash more than three times a second (2.3.1)."],
        ["Don’t spin forever", "Past a few seconds, show progress or a way out. People using a screen reader need to hear when it finishes, not only when it starts."],
      ],
      practices: [
        { kind: 'do', demo: () => spinner(), text: 'Centre the spinner in contexts where it is the main visual feedback.' },
        { kind: 'dont', demo: () => spinner({ off: true }), text: 'Don’t change the spinner’s colours or shape.' },
        { kind: 'dont', wide: true, demo: () => spinnerGrid(), text: 'Don’t use spinners excessively on a single page.' },
      ],
    },
    {
      id: 'toast', name: 'Toast', group: 'User feedback',
      overview: 'The toast is a notification component used to show short, contextual messages to users. It is temporary, doesn’t block the interface and is ideal for immediate feedback about actions the user has taken. Toasts can convey different states, such as success, error or neutral information, depending on context.',
      use: [
        ['Immediate feedback', 'When the user needs an immediate response to an action they performed.'],
        ['Temporary messages', 'To show information that doesn’t need prolonged or permanent interaction.'],
      ],
      avoid: [
        ['Extensive interaction', 'For messages that require extensive interaction or constant attention. In that case, consider a modal.'],
        ['Persistent notifications', 'For persistent notifications, use banners or other types of feedback.'],
      ],
      hero: 'toast',
      anatomy: {
        demo: () => toast('neutral', { mark: true }),
        parts: [
          ['Icon (optional)', 'Represents the state or type of message: a check for success, an alert for an error, or information for neutral.'],
          ['Message', 'Short text that communicates the feedback to the user.'],
          ['Close button', 'An icon that lets the user close the toast manually before it expires.'],
          ['Background colour', 'Green for success messages, red for error messages and grey for neutral or informational messages.'],
        ],
      },
      a11y: [
        ["Announce, don’t steal focus", "Use role=\"status\" (polite) for success and info, role=\"alert\" only for errors. Focus stays where the user was (4.1.3)."],
        ["Give people time", "A toast that disappears in three seconds fails anyone who reads slowly. Pause on hover and focus, allow a longer time, or keep it until dismissed (2.2.1)."],
        ["Reachable and not colour-only", "The close button is focusable with a visible name. The type is carried by an icon and text, not by green or red alone (1.4.1)."],
      ],
      practices: [
        { kind: 'do', demo: () => toast('success', { text: 'Files imported successfully!' }), text: 'Use short, clear messages.' },
        { kind: 'dont', demo: () => toast('neutral', { long: true, text: 'The institutional-winter files were imported, but some of them could not be processed because of their format.' }), text: 'Avoid long messages that don’t fit the space provided.' },
        { kind: 'do', demo: () => toast('error', { text: 'Updates were not saved. Try again.' }), text: 'Add icons to indicate the message context quickly.' },
        { kind: 'dont', demo: () => toast('success', { icon: true, close: false, text: 'Files imported successfully!' }), text: 'Don’t remove the close button. The user may want to dismiss the message before the planned time.' },
      ],
    },
    {
      id: 'banner-alert', name: 'Banner Alert', group: 'User feedback',
      overview: 'Banner Alert is a component used to communicate important messages to users without interrupting or blocking their workflow. It can show information such as alerts, news, tips or important notifications. Banners can include an icon and buttons for quick interactions, and they can be closed manually.',
      use: [
        ['Contextual messages', 'Use banners to give specific messages within the user’s current context.'],
        ['Temporary alerts', 'To communicate information that doesn’t need to persist in the interface for long.'],
      ],
      avoid: [
        ['Critical messages', 'For critical messages that demand immediate confirmation. In that case, use a modal.'],
        ['Passive notifications', 'For passive notifications that can be seen later, use a notification system.'],
      ],
      hero: 'banner',
      anatomy: {
        demo: () => banner('neutral', { text: 'Update available for download.', mark: true }),
        parts: [
          ['Banner body', 'Contains the main text describing the alert or message. It can include an icon for extra visual context.'],
          ['Action buttons (optional)', 'Primary and complementary actions related to the banner’s context.'],
          ['Close button', 'Lets the user close the banner manually.'],
        ],
      },
      a11y: [
        ["Pick the right live role", "Most banners are plain content in a region. Use role=\"alert\" only for urgent, time-sensitive messages, or it will interrupt everything else."],
        ["Colour is not the message", "Red, blue and grey each need an icon or a word like “Error” (1.4.1), and text contrast of 4.5:1 on every one of the four fills (1.4.3)."],
        ["Persistent and dismissible", "Keep it in the reading order where it appears, with actions reachable by keyboard and a close control with a name (2.1.1, 4.1.2)."],
      ],
      practices: [
        { kind: 'do', demo: () => banner('neutral', { actions: false, text: 'Update available.' }), text: 'Keep the banner text short and clear.' },
        { kind: 'dont', demo: () => banner('neutral', { text: 'Update available for download, and also please review the pending items, the storage plan and your profile.' }), text: 'Don’t overload the banner with text or unrelated actions.' },
        { kind: 'do', demo: () => banner('blue', { actions: false, text: 'Tip: you can drag items to organise them.' }), text: 'Offer a close button for messages that aren’t mandatory.' },
        { kind: 'dont', demo: () => banner('grey', { actions: false, close: false, text: 'Welcome to the product tour.' }), text: 'Don’t use banners for messages unrelated to the user’s context.' },
      ],
    },
  ];

  const GROUP_ORDER = ['Navigation & structure', 'User feedback'];

  /* ── Token documentation ───────────────────────────────── */
  const TOKENS = [
    {
      id: 'radius', name: 'Border radius',
      overview: 'Defines the curvature of element borders, influencing the design’s aesthetic: more formal or more friendly.',
      tips: ['Use circular borders for interactive elements, such as action buttons and profile images.', 'Combine border radius with shadows to create a friendlier, more modern style.', 'Keep the same radius for similar components in a layout.'],
      items: [['none', 'None', '0px', 0], ['xs', 'XS', '4px', 4], ['sm', 'SM', '8px', 8], ['md', 'MD', '16px', 16], ['lg', 'LG', '24px', 24], ['circular', 'Circular', '50%', '50%']],
      prefix: '$border-radius-',
      visual: (it) => `<span class="tk-shape" style="border-radius:${typeof it[3] === 'number' ? it[3] + 'px' : it[3]}"></span>`,
    },
    {
      id: 'width', name: 'Border width',
      overview: 'Border width defines an element’s visual weight.',
      tips: ['Prefer thin borders to keep the design light.', 'Use thick borders only in focus or highlight states.', 'Combine widths with colours to create clearer differentiation.'],
      items: [['none', 'None', '0px', 0], ['hairline', 'Hairline', '1px', 1], ['thin', 'Thin', '2px', 2], ['thick', 'Thick', '4px', 4], ['heavy', 'Heavy', '8px', 8]],
      prefix: '$border-width-',
      visual: (it) => `<span class="tk-shape tk-shape--outline${it[3] === 0 ? ' is-none' : ''}" style="border-width:${it[3]}px"></span>`,
    },
    {
      id: 'opacity', name: 'Opacity',
      overview: 'Defines the transparency of elements, allowing layers and hierarchy to be created.',
      tips: ['Use higher opacities for main elements, such as buttons.', 'Low opacities are ideal for backgrounds or less eye-catching layers.', 'Make sure text contrast is sufficient on translucent backgrounds.'],
      items: [['semiopaque', 'Semi opaque', '0.80', 0.8], ['intense', 'Intense', '0.64', 0.64], ['medium', 'Medium', '0.32', 0.32], ['light', 'Light', '0.16', 0.16], ['semitransparent', 'Semi transparent', '0.08', 0.08]],
      prefix: '$opacity-level-',
      visual: (it) => `<span class="tk-layers"><i></i><i style="opacity:${it[3]}"></i></span>`,
    },
    {
      id: 'shadow', name: 'Shadow',
      overview: 'Shadows add depth, separating layers in the layout.',
      tips: ['Use light shadows to keep the design minimal.', 'Prefer strong shadows for elements that need emphasis.'],
      items: [['1', 'Level 1', 'X 0 · Y 4 · B 8 · 8%', '0 4px 8px rgba(0,0,0,.08)'], ['2', 'Level 2', 'X 0 · Y 8 · B 24 · 16%', '0 8px 24px rgba(0,0,0,.16)'], ['3', 'Level 3', 'X 0 · Y 16 · B 32 · 16%', '0 16px 32px rgba(0,0,0,.16)'], ['4', 'Level 4', 'X 0 · Y 16 · B 48 · 24%', '0 16px 48px rgba(0,0,0,.24)']],
      prefix: '$shadow-level-',
      stage: true,
      visual: (it) => `<span class="tk-card" style="box-shadow:${it[3]}"></span>`,
    },
    {
      id: 'spacing', name: 'Spacing',
      overview: 'Spacing defines margins and padding, organising elements visually.',
      tips: ['Use small spacings to compact information.', 'Reserve wide spacings for sections that need clarity and focus.', 'Adjust spacings proportionally to the size of the elements.'],
      items: [['quarck', 'Quarck', '4px', 4], ['nano', 'Nano', '8px', 8], ['micro', 'Micro', '12px', 12], ['xxxs', 'XXXS', '16px', 16], ['xxs', 'XXS', '24px', 24], ['xs', 'XS', '32px', 32], ['sm', 'SM', '40px', 40], ['md', 'MD', '48px', 48], ['lg', 'LG', '56px', 56], ['xl', 'XL', '64px', 64], ['xxl', 'XXL', '80px', 80], ['xxxl', 'XXXL', '120px', 120], ['huge', 'Huge', '160px', 160], ['giant', 'Giant', '200px', 200]],
      prefix: '$spacing-',
      rows: true,
      visual: (it) => `<span class="tk-bar"><i style="--w:${(it[3] / 200) * 100}%"></i></span>`,
    },
    {
      id: 'type', name: 'Typography',
      overview: 'A set of text styles that establish hierarchy, from titles to captions. Sizes shown here are illustrative; the exact values live in the Figma file.',
      tips: ['Hierarchy: make sure titles and labels are visually distinguishable from body text and captions.', 'Consistency: use the specified sizes and weights uniformly across the interface.', 'Legibility: keep text readable, with adequate spacing and contrast.', 'Accessibility: respect contrast ratios and avoid very small text, especially for body and captions.', 'Scalability: reserve the largest styles for desktop and make sure they respond on smaller devices.'],
      type: [
        ['Title', 'Large, prominent text that establishes the visual hierarchy of the layout.', [['Title-XXL', 44, 'Main headlines, highlight sections or hero headers. Use sparingly for maximum impact.'], ['Title-XL', 30, 'Main headings in sections or pages that need to stand out, without the weight of XXL.'], ['Title-LG', 22, 'Subtitles or secondary titles. Works well to separate content blocks.'], ['Title-MD', 19, 'Smaller subtitles that emphasise content sections without overloading the layout.'], ['Title-SM', 16, 'A compact title for smaller sections or card layouts.'], ['Title-XS', 14, 'Smaller titles or supporting text with low emphasis.'], ['Title-XXS', 11, 'The smallest title style, for micro-content such as small widgets.']]],
        ['Label', 'Used in UI components or to categorise content.', [['Label-LG', 17, 'Large form labels, tab titles or navigation menus, in components with a higher visual hierarchy.'], ['Label-MD', 15, 'Medium labels, such as dropdown items or secondary navigation.'], ['Label-SM', 12, 'Small buttons, tooltips or compact labels in dense interfaces.']]],
        ['Body', 'Default styles for paragraphs and general content.', [['Body-MD', 16, 'The main size for desktop text. Ideal for articles, descriptions and forms.'], ['Body-SM', 14, 'Secondary text, such as captions, disclaimers or lower-importance content.']]],
        ['Also', 'Overline, Caption and Link.', [['Overline', 11, 'Small introductory or contextual text above a title or section. Semibold for section identifiers; Medium for subtler metadata such as dates and categories.'], ['Caption', 12, 'Small, descriptive text for image captions, charts and other visual elements.'], ['Link', 15, 'Specific styles for links, ensuring visual distinction and consistency.']]],
      ],
    },
  ];

  /* ── Rendering helpers ─────────────────────────────────── */
  const list = (rows) => rows.map(([t, d]) => `<li><strong>${t}.</strong> ${d}</li>`).join('');

  const renderTypes = (kind) => {
    const set = kind === 'toast' ? TOAST : BANNER;
    const order = kind === 'toast' ? ['success', 'error', 'neutral'] : ['neutral', 'red', 'blue', 'grey'];
    const note = {
      success: ['Indicates that an action was completed successfully.', '“File uploaded successfully.”'],
      error: ['Indicates that a problem or failure occurred.', '“Failed to save the file.”'],
      neutral: kind === 'toast'
        ? ['Provides general information or status, without a positive or negative connotation.', '“Update completed.”']
        : ['Less important information that doesn’t impact the user experience.', '“Update available for download.”'],
      red: ['Messages that need immediate attention and may affect system use (error or critical alert).', '“Low storage space.”'],
      blue: ['Tips, news or useful information for the user (informative).', '“Tip: you can drag items to organise them.”'],
      grey: ['Messages that demand attention but don’t block the user (notices).', '“You have pending items to review.”'],
    };
    return `<section class="ds-sec ds-sec--types">
      <h4 class="ds-sec__label">Types of ${kind === 'toast' ? 'toast' : 'banner'}</h4>
      <ul class="ds-types${kind === 'banner' ? ' ds-types--2' : ''}">${order.map(t => `
        <li>
          <div class="ds-types__demo">${kind === 'toast' ? toast(t) : banner(t, { actions: false })}</div>
          <p><strong>${set[t].label}.</strong> ${note[t][0]} <span class="ds-types__ex">Example: ${note[t][1]}</span></p>
        </li>`).join('')}</ul>
    </section>`;
  };

  const renderHero = (c) => {
    if (c.hero === 'pagination') {
      return `<div class="ds-hero__inner" data-hero="pagination"></div>`;
    }
    if (c.hero === 'toast') {
      return `<div class="ds-hero__inner ds-hero__inner--stack" data-hero="toast">
        <div class="ds-hero__live" data-live>${toast('success')}</div>
        <div class="ds-seg ds-seg--small" role="group" aria-label="Toast type">
          ${['success', 'error', 'neutral'].map((t, i) => `<button type="button" class="ds-seg__btn${i === 0 ? ' is-on' : ''}" data-type="${t}" aria-pressed="${i === 0}">${TOAST[t].label}</button>`).join('')}
        </div></div>`;
    }
    if (c.hero === 'banner') {
      return `<div class="ds-hero__inner ds-hero__inner--stack ds-hero__inner--wide" data-hero="banner">
        <div class="ds-hero__live" data-live>${banner('neutral')}</div>
        <div class="ds-seg ds-seg--small" role="group" aria-label="Banner type">
          ${['neutral', 'red', 'blue', 'grey'].map((t, i) => `<button type="button" class="ds-seg__btn${i === 0 ? ' is-on' : ''}" data-type="${t}" aria-pressed="${i === 0}">${BANNER[t].label}</button>`).join('')}
        </div></div>`;
    }
    return `<div class="ds-hero__inner">${c.hero()}</div>`;
  };

  const renderComponent = (c, idx) => {
    const next = COMPONENTS[(idx + 1) % COMPONENTS.length];
    return `
      <header class="ds-doc__head">
        <p class="ds-doc__eyebrow">${c.group}</p>
        <h3 class="ds-doc__title">${c.name}</h3>
      </header>
      <div class="ds-hero">${renderHero(c)}</div>

      <section class="ds-sec">
        <h4 class="ds-sec__label">Overview</h4>
        <p class="ds-sec__lead">${c.overview}</p>
      </section>

      <div class="ds-when">
        <section class="ds-sec ds-sec--do">
          <h4 class="ds-sec__label"><span class="ds-tick">${ICON.check}</span> When to use</h4>
          <ul class="ds-list">${list(c.use)}</ul>
        </section>
        <section class="ds-sec ds-sec--dont">
          <h4 class="ds-sec__label"><span class="ds-tick ds-tick--no">${ICON.x}</span> When not to use</h4>
          <ul class="ds-list">${list(c.avoid)}</ul>
        </section>
      </div>

      ${c.id === 'toast' ? renderTypes('toast') : ''}
      ${c.id === 'banner-alert' ? renderTypes('banner') : ''}

      <section class="ds-sec">
        <h4 class="ds-sec__label">Anatomy</h4>
        <div class="ds-anatomy">
          <div class="ds-anatomy__stage"><div class="ds-anatomy__demo">${c.anatomy.demo()}</div></div>
          <ol class="ds-parts">${c.anatomy.parts.map(([t, d], i) => `<li data-part="${i + 1}" tabindex="0"><strong>${t}.</strong> ${d}</li>`).join('')}</ol>
        </div>
      </section>

      <section class="ds-sec">
        <h4 class="ds-sec__label">Best practices</h4>
        <div class="ds-practices">
          ${c.practices.map(p => `
            <figure class="ds-practice ds-practice--${p.kind}${p.wide ? ' ds-practice--wide' : ''}">
              <div class="ds-practice__tile">${p.demo()}</div>
              <figcaption><span class="ds-badge ds-badge--${p.kind}">${p.kind === 'do' ? ICON.check + ' Do' : ICON.x + ' Don’t'}</span><span>${p.text}</span></figcaption>
            </figure>`).join('')}
        </div>
      </section>

      ${c.a11y ? `<section class="ds-sec ds-sec--a11y"><h4 class="ds-sec__label"><span class="ds-chip">WCAG 2.2</span> Accessibility</h4><ul class="ds-list">${list(c.a11y)}</ul></section>` : ''}

      ${c.style ? `<section class="ds-sec"><h4 class="ds-sec__label">Style &amp; customisation</h4><ul class="ds-list">${list(c.style)}</ul></section>` : ''}

      <footer class="ds-doc__foot">
        <button type="button" class="ds-next" data-go="${next.id}">
          <span class="ds-next__dir">Next component</span>
          <span class="ds-next__name">${next.name} <span aria-hidden="true">→</span></span>
        </button>
      </footer>`;
  };

  /* ── Hero interactions ─────────────────────────────────── */
  const pageWindow = (cur, total = 10) => {
    if (cur <= 4) return [1, 2, 3, 4, '…', total];
    if (cur >= total - 3) return [1, '…', total - 3, total - 2, total - 1, total];
    return [1, '…', cur - 1, cur, cur + 1, '…', total];
  };

  const initPagination = (root) => {
    const host = $('[data-hero="pagination"]', root);
    if (!host) return;
    let cur = 1;
    const draw = (animate) => {
      const pages = pageWindow(cur);
      host.innerHTML = `<div class="pg pg--live" role="navigation" aria-label="Pagination demo">
        <button type="button" class="pg__nav" data-step="-1" aria-label="Previous page" ${cur === 1 ? 'disabled' : ''}>${ICON.chevL}</button>
        ${pages.map(p => p === '…'
          ? '<span class="pg__gap" aria-hidden="true">…</span>'
          : `<button type="button" class="pg__page${p === cur ? ' is-current' : ''}" data-page="${p}" ${p === cur ? 'aria-current="page"' : ''}>${p}</button>`).join('')}
        <button type="button" class="pg__nav" data-step="1" aria-label="Next page" ${cur === 10 ? 'disabled' : ''}>${ICON.chevR}</button>
      </div>`;
      if (animate && !reduceMotion.matches) {
        const el = $('.pg__page.is-current', host);
        if (el) el.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
    };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const hadFocus = b.getAttribute('data-page') || b.getAttribute('data-step');
      if (b.dataset.page) cur = +b.dataset.page;
      else if (b.dataset.step) cur = Math.min(10, Math.max(1, cur + +b.dataset.step));
      draw(true);
      const target = b.dataset.page ? $(`[data-page="${cur}"]`, host) : $(`[data-step="${b.dataset.step}"]`, host) || $('.is-current', host);
      if (hadFocus && target) target.focus({ preventScroll: true });
    });
    draw(false);
  };

  const initSwitcher = (root, key) => {
    const host = $(`[data-hero="${key}"]`, root);
    if (!host) return;
    const live = $('[data-live]', host);
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.ds-seg__btn');
      if (!b) return;
      $$('.ds-seg__btn', host).forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
      live.innerHTML = key === 'toast' ? toast(b.dataset.type) : banner(b.dataset.type);
      if (!reduceMotion.matches) {
        live.firstElementChild.animate(
          [{ opacity: 0, transform: 'translateY(8px) scale(.98)' }, { opacity: 1, transform: 'none' }],
          { duration: 280, easing: 'cubic-bezier(.25,.46,.45,.94)' }
        );
      }
    });
  };

  /* ── Anatomy linking (hover / focus a part to highlight it) ── */
  const wireAnatomy = (root) => {
    $$('.ds-anatomy', root).forEach(block => {
      const set = (n, on) => $$(`[data-part="${n}"]`, block).forEach(el => el.classList.toggle('is-hot', on));
      block.addEventListener('pointerover', (e) => { const p = e.target.closest('[data-part]'); if (p && block.contains(p)) set(p.dataset.part, true); });
      block.addEventListener('pointerout', (e) => { const p = e.target.closest('[data-part]'); if (p) set(p.dataset.part, false); });
      block.addEventListener('focusin', (e) => { const p = e.target.closest('[data-part]'); if (p) set(p.dataset.part, true); });
      block.addEventListener('focusout', (e) => { const p = e.target.closest('[data-part]'); if (p) set(p.dataset.part, false); });
    });
  };

  /* ── Component browser ─────────────────────────────────── */
  const initBrowser = () => {
    const mount = $('[data-ds-browser]');
    if (!mount) return;
    const nav = $('[data-ds-nav]', mount);
    const panel = $('[data-ds-panel]', mount);
    const indicator = $('.ds-nav__indicator', nav);

    nav.insertAdjacentHTML('beforeend', GROUP_ORDER.map(g => `
      <div class="ds-nav__group" role="presentation">
        <p class="ds-nav__title" aria-hidden="true">${g}</p>
        ${COMPONENTS.filter(c => c.group === g).map(c => `<button type="button" role="tab" class="ds-nav__btn" id="tab-${c.id}" aria-controls="ds-panel" aria-selected="false" tabindex="-1" data-id="${c.id}">${c.name}</button>`).join('')}
      </div>`).join(''));

    const tabs = $$('.ds-nav__btn', nav);
    let current = null;
    let swapTimer = null;

    const moveIndicator = (btn) => {
      if (getComputedStyle(indicator).display === 'none') return;
      indicator.style.height = `${btn.offsetHeight}px`;
      indicator.style.transform = `translateY(${btn.offsetTop}px)`;
    };

    const show = (id, { focus = false, instant = false, push = true } = {}) => {
      const idx = COMPONENTS.findIndex(c => c.id === id);
      if (idx < 0 || id === current) return;
      const c = COMPONENTS[idx];
      const first = current === null;
      current = id;
      tabs.forEach(t => {
        const on = t.dataset.id === id;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-on', on);
        if (on) {
          moveIndicator(t);
          if (focus) t.focus({ preventScroll: true });
          // keep the active tab in view on the horizontal mobile rail
          if (nav.scrollWidth > nav.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        }
      });
      panel.setAttribute('aria-labelledby', `tab-${id}`);

      const swap = () => {
        panel.innerHTML = renderComponent(c, idx);
        initPagination(panel);
        initSwitcher(panel, 'toast');
        initSwitcher(panel, 'banner');
        wireAnatomy(panel);
        panel.dataset.state = 'in';
        panel.scrollTop = 0;
      };

      clearTimeout(swapTimer);
      if (first || instant || reduceMotion.matches) {
        swap();
      } else {
        panel.dataset.state = 'out';
        swapTimer = setTimeout(swap, 160);
      }
      if (push && !first) {
        try { history.replaceState(null, '', `#component-${id}`); } catch (_) { /* optional */ }
      }
    };

    // Click and keyboard (arrow keys move between tabs)
    nav.addEventListener('click', (e) => {
      const b = e.target.closest('.ds-nav__btn');
      if (b) show(b.dataset.id);
    });
    nav.addEventListener('keydown', (e) => {
      const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const i = tabs.findIndex(t => t.dataset.id === current);
      let n = i;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      show(tabs[n].dataset.id, { focus: true });
    });
    panel.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]');
      if (!go) return;
      show(go.dataset.go);
      const top = mount.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });

    // The panel fades in once the new content is in place.
    window.addEventListener('resize', () => { const t = tabs.find(x => x.classList.contains('is-on')); if (t) moveIndicator(t); });

    const fromHash = (location.hash.match(/^#component-(.+)$/) || [])[1];
    const start = COMPONENTS.some(c => c.id === fromHash) ? fromHash : 'pagination';
    show(start, { push: false });
    // Indicator needs fonts/layout to settle before it can be measured.
    requestAnimationFrame(() => { const t = tabs.find(x => x.classList.contains('is-on')); if (t) moveIndicator(t); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const t = tabs.find(x => x.classList.contains('is-on')); if (t) moveIndicator(t); });
  };

  /* ── Token explorer ────────────────────────────────────── */
  const renderTokens = (t) => {
    if (t.type) {
      return `
        <p class="ds-sec__lead">${t.overview}</p>
        <div class="ds-type">${t.type.map(([group, blurb, rows]) => `
          <div class="ds-type__group">
            <h4 class="ds-type__name">${group}<span>${blurb}</span></h4>
            ${rows.map(([name, size, use], i) => `
              <div class="ds-type__row" style="--i:${i}">
                <span class="ds-type__sample" style="font-size:${size}px">${name.replace('-', ' ')}</span>
                <span class="ds-type__token"><code>${name}</code></span>
                <span class="ds-type__use">${use}</span>
              </div>`).join('')}
          </div>`).join('')}</div>
        <h4 class="ds-sec__label ds-sec__label--gap">General best practices</h4>
        <ul class="ds-tips">${t.tips.map(x => `<li>${x}</li>`).join('')}</ul>`;
    }
    return `
      <p class="ds-sec__lead">${t.overview}</p>
      <div class="ds-tk${t.rows ? ' ds-tk--rows' : ''}${t.stage ? ' ds-tk--stage' : ''}">
        ${t.items.map((it, i) => `
          <div class="ds-tk__item" style="--i:${i}" tabindex="0">
            <div class="ds-tk__visual">${t.visual(it)}</div>
            <div class="ds-tk__meta">
              <code>${t.prefix}${it[0]}</code>
              <strong>${it[1]}</strong>
              <span>${it[2]}</span>
            </div>
          </div>`).join('')}
      </div>
      <h4 class="ds-sec__label ds-sec__label--gap">Best practices for designers</h4>
      <ul class="ds-tips">${t.tips.map(x => `<li>${x}</li>`).join('')}</ul>`;
  };

  const initTokens = () => {
    const mount = $('[data-ds-tokens]');
    if (!mount) return;
    const bar = $('[data-tk-tabs]', mount);
    const out = $('[data-tk-panel]', mount);
    const thumb = $('.ds-seg__thumb', bar);
    bar.insertAdjacentHTML('beforeend', TOKENS.map(t => `<button type="button" role="tab" class="ds-seg__btn" id="tk-${t.id}" aria-controls="tk-panel" aria-selected="false" tabindex="-1" data-id="${t.id}">${t.name}</button>`).join(''));
    const tabs = $$('.ds-seg__btn', bar);
    let current = null, timer = null;

    const moveThumb = (btn) => {
      if (!thumb) return;
      thumb.style.width = `${btn.offsetWidth}px`;
      thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
    };

    const show = (id, focus = false) => {
      if (id === current) return;
      const t = TOKENS.find(x => x.id === id);
      const first = current === null;
      current = id;
      tabs.forEach(b => {
        const on = b.dataset.id === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        if (on) {
          moveThumb(b);
          if (focus) b.focus({ preventScroll: true });
          if (bar.scrollWidth > bar.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        }
      });
      out.setAttribute('aria-labelledby', `tk-${id}`);
      const swap = () => { out.innerHTML = renderTokens(t); out.dataset.state = 'in'; };
      clearTimeout(timer);
      if (first || reduceMotion.matches) swap();
      else { out.dataset.state = 'out'; timer = setTimeout(swap, 140); }
    };

    bar.addEventListener('click', (e) => { const b = e.target.closest('.ds-seg__btn'); if (b) show(b.dataset.id); });
    bar.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const i = tabs.findIndex(b => b.dataset.id === current);
      let n = i;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      show(tabs[n].dataset.id, true);
    });
    window.addEventListener('resize', () => { const b = tabs.find(x => x.classList.contains('is-on')); if (b) moveThumb(b); });
    show('spacing');
    requestAnimationFrame(() => { const b = tabs.find(x => x.classList.contains('is-on')); if (b) moveThumb(b); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const b = tabs.find(x => x.classList.contains('is-on')); if (b) moveThumb(b); });
  };


  /* ── Accessibility: states explorer ───────────────────── */
  const CHK = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
  const DASH = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 8h8"/></svg>';

  const A11Y = {
    accordion: {
      label: 'Accordion', fileLabel: 'What the file specifies',
      render: (t) => `<div class="acc"><button type="button" class="acc__btn" id="acc-${t}-btn" aria-expanded="false" aria-controls="acc-${t}"><span>Accordion title</span><span class="acc__icon" aria-hidden="true"></span></button><div class="acc__panel" id="acc-${t}" role="region" aria-labelledby="acc-${t}-btn"><div><p>${t === 'l' ? 'The body copy sits in a region named by its button, so a screen reader user can jump straight to it.' : 'The same component on a dark surface needs its own contrast check, not a reuse of the light result.'}</p></div></div></div>`,
      apply: (el, k) => el.querySelector('.acc__btn').setAttribute('aria-expanded', k === 'open'),
      states: {
        default: ['Default', 'Accordion title, collapsed, button', 'Same words as hover. Speech describes role and state, not appearance.', 'No change from the base: label and icon use $neutral-color-low-pure, with a plus icon.', 'Label needs 4.5:1 and the icon 3:1 (1.4.3, 1.4.11). The whole 40 px row should be the click target, not only the icon.'],
        hover: ['Hover', 'Accordion title, collapsed, button', 'Hover changes nothing here. A screen reader never hears it.', 'Light: background $brand-color-primary-light. On colour: $neutral-color-high-pure at $opacity-level-medium.', 'Hover is a mouse-only cue, so it can’t be the only signal. A semi-transparent fill takes its colour from whatever sits behind it, so contrast must be checked on every background, not once.'],
        open: ['Open', 'Accordion title, expanded, button', 'One word changed: collapsed became expanded. That is aria-expanded at work.', 'Icon swaps from plus to close, and the body copy appears in $neutral-color-low-dark.', 'An icon swap means nothing to VoiceOver, so the state has to live in aria-expanded (4.1.2). The icon shape can’t be the only cue (1.4.1).'],
        focus: ['Focus-visible', 'Accordion title, collapsed, button', 'The ring is for sighted keyboard users. Speech already tells everyone else where they are.', 'Not documented. The file shows Default, Hover and Open, so this state is my proposal.', 'Add a Focus-visible state: a two-tone ring so it holds on light and on-colour backgrounds, 3:1 against neighbours (1.4.11), and never clipped or covered by sticky UI (2.4.11).'],
      },
    },
    button: {
      label: 'Button', fileLabel: 'What the design needs',
      render: () => `<button type="button" class="cb"><span class="cb__spin" aria-hidden="true"></span><span class="cb__txt">Save changes</span></button>`,
      apply: (el, k) => { const b = el.querySelector('.cb'); b.disabled = k === 'disabled'; b.setAttribute('aria-busy', k === 'loading'); el.querySelector('.cb__txt').textContent = k === 'loading' ? 'Saving…' : 'Save changes'; },
      states: {
        default: ['Default', 'Save changes, button', 'Role and name. Nothing about colour or shape.', 'A visible label, a 40 px height and a fill that reads as a control.', 'Label needs 4.5:1 against the fill (1.4.3). A 40 px height clears the 24 px minimum target (2.5.8).'],
        hover: ['Hover', 'Save changes, button', 'Hover changes nothing here. A screen reader never hears it.', 'A small shift in the fill, so the change is visible but the label stays legible.', 'Touch has no hover, so it can’t be the only cue that something is interactive. Keep the label at 4.5:1 while hovered.'],
        pressed: ['Pressed', 'Save changes, button', 'Nothing extra is announced. If the press changes something, announce that change.', 'A slightly darker fill and a small scale shift while the button is held.', 'Feedback must not depend on colour alone, which is why the shape shifts a little as well (1.4.1).'],
        focus: ['Focus-visible', 'Save changes, button', 'Focus is announced as you arrive. The ring is for sighted keyboard users.', 'A two-tone ring, 2 px, offset from the button, so it reads on light and dark.', 'Ring at 3:1 against both the button and the surface behind it (1.4.11, 2.4.7). Use :focus-visible so mouse clicks don’t show it.'],
        disabled: ['Disabled', 'Save changes, dimmed, button', 'VoiceOver says “dimmed”, so it knows the control exists but can’t be used.', 'Reduced opacity, no hover or press response, and a not-allowed cursor.', 'Disabled controls are exempt from contrast but should stay legible. A disabled button leaves the tab order, so say nearby why it’s unavailable, or use aria-disabled to keep it reachable.'],
        loading: ['Loading', 'Saving…, button', 'The label changes and a status message announces “Saving” once. The spinner alone is silent.', 'Keep the width fixed so the layout doesn’t jump, and show the spinner beside the new label.', 'Set aria-busy, ignore repeat clicks, announce the result (4.1.3) and calm the spinner for reduced motion.'],
      },
    },
    input: {
      label: 'Text input', fileLabel: 'What the design needs',
      render: (t) => `<div class="ci"><label for="ci-${t}">Email</label><input id="ci-${t}" class="ci__in" type="email" placeholder="name@example.com" autocomplete="off"><p class="ci__err" id="ci-${t}-err" hidden><span aria-hidden="true">!</span> Enter an email like name@example.com</p></div>`,
      apply: (el, k) => { const i = el.querySelector('.ci__in'), e = el.querySelector('.ci__err'); i.disabled = k === 'disabled'; i.setAttribute('aria-invalid', k === 'error'); if (k === 'error') i.setAttribute('aria-describedby', e.id); else i.removeAttribute('aria-describedby'); e.hidden = k !== 'error'; },
      states: {
        default: ['Default', 'Email, edit text', 'The label is read, not the placeholder. A placeholder is not a label.', 'A persistent label above the field and a border that is visible at rest.', 'A visible, persistent label (1.3.1, 3.3.2). The field border needs 3:1 against its surface (1.4.11): pale grey borders usually fail.'],
        hover: ['Hover', 'Email, edit text', 'Hover changes nothing here. A screen reader never hears it.', 'A darker border, nothing more.', 'Don’t let hover be the only sign that a field is editable. The border has to be visible before anyone hovers.'],
        focus: ['Focus-visible', 'Email, edit text', 'Focus is announced on arrival, together with the label and role.', 'A thicker border plus the two-tone ring, not a colour change alone.', 'A clear ring, not just a different border colour (2.4.7, 1.4.11). Try typing in the live field.'],
        error: ['Error', 'Email, edit text, invalid data. Enter an email like name@example.com', 'aria-invalid and aria-describedby let VoiceOver read the problem with the field.', 'Red border, an icon, and a message in words that says how to fix it.', 'Say what is wrong and how to fix it in text (3.3.1, 3.3.3), with an icon as well as red (1.4.1). On submit, move focus to the first error.'],
        disabled: ['Disabled', 'Email, dimmed, edit text', 'VoiceOver says “dimmed” and skips the field when tabbing.', 'Muted fill and text, no hover response.', 'Prefer read-only when the value still matters. Disabled values are skipped by the keyboard and are often hard to read.'],
      },
    },
    checkbox: {
      label: 'Checkbox', fileLabel: 'What the design needs',
      render: () => `<label class="cc"><input type="checkbox" class="cc__in"><span class="cc__box" aria-hidden="true"><i class="cc__tick">${CHK}</i><i class="cc__dash">${DASH}</i></span><span>Email me updates</span></label>`,
      apply: (el, k) => { const i = el.querySelector('.cc__in'); i.indeterminate = k === 'mixed'; i.checked = k === 'checked'; i.disabled = k === 'disabled'; },
      states: {
        default: ['Unchecked', 'Email me updates, unchecked, checkbox', 'Name, state and role, in that order.', 'An empty box with a visible border, with the label inside the click area.', 'The whole row is clickable, well above the 24 px target (2.5.8). Box border 3:1 (1.4.11).'],
        checked: ['Checked', 'Email me updates, checked, checkbox', 'One word changed: unchecked became checked.', 'A filled box with a tick.', 'A tick shape, not just a colour change (1.4.1). The state is read from the native checked property.'],
        mixed: ['Mixed', 'Email me updates, mixed, checkbox', 'Mixed is what a parent says when only some of its children are selected.', 'A dash instead of a tick, in the filled box.', 'Needs its own glyph and the indeterminate property. Use it for select-all groups, not as a third choice.'],
        focus: ['Focus-visible', 'Email me updates, unchecked, checkbox', 'Focus is announced on arrival. Space toggles it.', 'The two-tone ring wraps the box.', 'The ring must not be hidden by the label or clipped by the container (2.4.7, 2.4.11). Press Space on the live one.'],
        disabled: ['Disabled', 'Email me updates, dimmed, checkbox', 'VoiceOver says “dimmed”.', 'Reduced opacity on the box and label.', 'Keep the label readable, and when the reason isn’t obvious, say why it’s unavailable.'],
      },
    },
    switch: {
      label: 'Switch', fileLabel: 'What the design needs',
      render: () => `<button type="button" class="cs" role="switch" aria-checked="false"><span class="cs__track" aria-hidden="true"><span class="cs__thumb"></span></span><span class="cs__lbl">Notifications</span><span class="cs__st" aria-hidden="true">Off</span></button>`,
      apply: (el, k) => { const b = el.querySelector('.cs'); b.setAttribute('aria-checked', k === 'on'); b.disabled = k === 'disabled'; el.querySelector('.cs__st').textContent = k === 'on' ? 'On' : 'Off'; },
      states: {
        default: ['Off', 'Notifications, off, switch', 'Role “switch” tells people it applies immediately.', 'Thumb on the left, a muted track, and the word “Off”.', 'On and off must differ by more than colour: thumb position and the On/Off word both carry it (1.4.1).'],
        on: ['On', 'Notifications, on, switch', 'One word changed: off became on.', 'Thumb on the right, a filled track, and the word “On”.', 'A switch takes effect immediately. If it needs a Save step, use a checkbox instead.'],
        focus: ['Focus-visible', 'Notifications, off, switch', 'Focus is announced on arrival. Space toggles it.', 'The two-tone ring around the whole control.', 'Ring at 3:1 against the track and the surface (1.4.11). Tab to the live one and press Space.'],
        disabled: ['Disabled', 'Notifications, dimmed, switch', 'VoiceOver says “dimmed”.', 'Reduced opacity, no response to hover.', 'Stays legible and keeps its last value visible, so people can still read the current setting.'],
      },
    },
  };

  const initA11y = () => {
    const root = document.querySelector('[data-ds-a11y]');
    if (!root) return;
    const compBar = root.querySelector('[data-a11y-comps]');
    const stateBar = root.querySelector('[data-a11y-states]');
    const mounts = [...root.querySelectorAll('[data-a11y-mount]')];
    const q = (n) => root.querySelector(`[data-a11y-${n}]`);
    const [say, hint, fileEl, checkEl, fileK] = ['say', 'hint', 'file', 'check', 'filek'].map(q);
    let comp = 'accordion', key = 'default';

    compBar.insertAdjacentHTML('beforeend', Object.entries(A11Y).map(([id, c], i) => `<button type="button" class="ds-seg__btn${i ? '' : ' is-on'}" data-comp="${id}" aria-pressed="${!i}">${c.label}</button>`).join(''));

    const moveThumb = (bar) => {
      const on = bar.querySelector('.is-on'), th = bar.querySelector('.ds-seg__thumb');
      if (!on || !th) return;
      th.style.width = on.offsetWidth + 'px';
      th.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const swap = (el, text) => {
      if (el.textContent === text) return;
      el.classList.add('is-swap');
      setTimeout(() => { el.textContent = text; el.classList.remove('is-swap'); }, 120);
    };
    const buildStates = () => {
      const st = A11Y[comp].states;
      stateBar.querySelectorAll('.ds-seg__btn').forEach(b => b.remove());
      stateBar.insertAdjacentHTML('beforeend', Object.entries(st).map(([k, v]) => `<button type="button" class="ds-seg__btn" data-state="${k}" aria-pressed="false">${v[0]}</button>`).join(''));
    };
    const show = () => {
      const c = A11Y[comp], st = c.states[key];
      root.dataset.force = key; root.dataset.comp = comp;
      stateBar.querySelectorAll('.ds-seg__btn').forEach(b => { const on = b.dataset.state === key; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      compBar.querySelectorAll('.ds-seg__btn').forEach(b => { const on = b.dataset.comp === comp; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      mounts.forEach(m => c.apply(m, key));
      swap(say, st[1]); swap(hint, st[2]); swap(fileEl, st[3]); swap(checkEl, st[4]); swap(fileK, c.fileLabel);
      moveThumb(compBar); moveThumb(stateBar);
    };
    const render = (instant) => {
      const go = () => { buildStates(); mounts.forEach(m => { m.innerHTML = A11Y[comp].render(m.dataset.a11yMount); }); show(); mounts.forEach(m => m.classList.remove('is-swap')); };
      if (instant) return go();
      mounts.forEach(m => m.classList.add('is-swap'));
      setTimeout(go, 140);
    };

    compBar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-comp]');
      if (!b || b.dataset.comp === comp) return;
      comp = b.dataset.comp; key = 'default'; render();
    });
    stateBar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-state]');
      if (!b) return;
      key = b.dataset.state; show();
    });
    // The controls themselves are real, so using them moves the state too.
    root.addEventListener('click', (e) => {
      if (e.target.closest('.acc__btn')) { key = e.target.closest('.acc__btn').getAttribute('aria-expanded') === 'true' ? 'default' : 'open'; show(); }
      else if (e.target.closest('.cs')) { const b = e.target.closest('.cs'); key = b.disabled ? key : (b.getAttribute('aria-checked') === 'true' ? 'default' : 'on'); show(); }
    });
    root.addEventListener('change', (e) => {
      if (e.target.matches('.cc__in')) { key = e.target.checked ? 'checked' : 'default'; show(); }
    });
    render(true);
    window.addEventListener('resize', () => { moveThumb(compBar); moveThumb(stateBar); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { moveThumb(compBar); moveThumb(stateBar); });
  };

  const CARD_TYPES = {
    task: {
      label: 'Task', eyebrow: 'Task', pill: ['amber', 'Due Friday'],
      body: `<h3 class="dcx__title">Review the quarterly plan</h3><p class="dcx__meta">Assigned to you · 3 comments</p><div class="dcx__bar" role="img" aria-label="3 of 5 steps done"><i></i></div><p class="dcx__steps">3 of 5 steps done</p>`,
      action: 'Open task',
    },
    collection: {
      label: 'Collection', eyebrow: 'Collection', pill: ['teal', '24 items'],
      body: `<div class="dcx__media" aria-hidden="true"></div><h3 class="dcx__title">Winter materials</h3><p class="dcx__meta">Institutional · updated yesterday</p>`,
      action: 'View collection',
    },
    metric: {
      label: 'Metric', eyebrow: 'Overview', pill: ['green', '+4.2%'],
      body: `<p class="dcx__big">1,284</p><h3 class="dcx__title dcx__title--sm">Active users this week</h3><p class="dcx__meta">Compared with the previous 7 days</p><svg class="dcx__spark" viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true"><path d="M2 28 L30 22 L58 25 L88 14 L118 18 L148 8 L198 4"/></svg>`,
      action: 'See details',
    },
    person: {
      label: 'Person', eyebrow: 'Team', pill: ['teal', 'Online'],
      body: `<div class="dcx__person"><span class="dcx__avatar" aria-hidden="true">MO</span><div><h3 class="dcx__title">Maya Ortiz</h3><p class="dcx__meta">Product designer</p></div></div><p class="dcx__meta">Working on the onboarding flow · 2 reviews waiting</p>`,
      action: 'View profile',
    },
  };

  const initCards = () => {
    const root = document.querySelector('[data-dcx]');
    if (!root) return;
    const stage = root.querySelector('[data-dcx-stage]');
    const card = root.querySelector('[data-dcx-card]');
    const bar = root.querySelector('[data-dcx-types]');
    const toggle = root.querySelector('[data-dcx-toggle]');
    const tLabel = root.querySelector('[data-dcx-toggle-label]');
    const [head, body, foot] = card.querySelectorAll('.dcx__z');
    let cur = 'task';

    bar.insertAdjacentHTML('beforeend', Object.entries(CARD_TYPES).map(([id, t], i) => `<button type="button" class="ds-seg__btn${i ? '' : ' is-on'}" data-type="${id}" aria-pressed="${!i}">${t.label}</button>`).join(''));
    const moveThumb = () => {
      const on = bar.querySelector('.is-on'), th = bar.querySelector('.ds-seg__thumb');
      if (on && th) { th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`; }
    };
    const fill = () => {
      const t = CARD_TYPES[cur];
      head.innerHTML = `<span class="dcx__eyebrow">${t.eyebrow}</span><span class="dcx__pill dcx__pill--${t.pill[0]}">${t.pill[1]}</span>`;
      body.innerHTML = t.body;
      foot.innerHTML = `<a href="#core" class="dcx__link">${t.action} <span aria-hidden="true">→</span></a>`;
      bar.querySelectorAll('.ds-seg__btn').forEach(b => { const on = b.dataset.type === cur; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      moveThumb();
    };
    const swap = (first) => {
      if (first) return fill();
      const zs = [head, body, foot];
      zs.forEach((z, i) => setTimeout(() => z.classList.add('is-swap'), i * 40));
      setTimeout(() => { fill(); zs.forEach((z, i) => setTimeout(() => z.classList.remove('is-swap'), i * 60)); }, 220);
    };
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b || b.dataset.type === cur) return;
      cur = b.dataset.type; swap(false);
    });

    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', on);
      root.classList.toggle('is-outlined', on);
      tLabel.textContent = on ? 'Hide structure' : 'Show structure';
    });

    const parts = root.querySelectorAll('.dcx__parts li');
    const hot = (n) => { if (n) root.dataset.hot = n; else delete root.dataset.hot; parts.forEach(p => p.classList.toggle('is-hot', p.dataset.n === n)); };
    parts.forEach(p => {
      p.addEventListener('pointerenter', () => hot(p.dataset.n));
      p.addEventListener('pointerleave', () => hot(null));
      p.addEventListener('focus', () => hot(p.dataset.n));
      p.addEventListener('blur', () => hot(null));
    });
    card.addEventListener('pointerover', (e) => { const z = e.target.closest('.dcx__z'); if (z) hot(z.dataset.n); });
    card.addEventListener('pointerleave', () => hot(null));

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      stage.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        stage.classList.add('is-tilting');
        card.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      stage.addEventListener('pointerleave', () => {
        stage.classList.remove('is-tilting');
        card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg');
      });
    }
    fill();
    window.addEventListener('resize', moveThumb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveThumb);
  };

  const boot = () => { initTokens(); initBrowser(); initA11y(); initCards(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
