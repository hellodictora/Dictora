/* Encore assistant core: the one brain behind the AI receptionist, the concierge chat, Ask Encore and the predictive
 * concierge. It understands a message, applies the escalation rules the Receptionist console shows, searches the
 * catalog, and writes replies when no model is available. It has no dependencies and runs in Node (the API, via
 * require) and in the browser (window.EncoreAssistantCore), so both sides follow exactly the same rules.
 *
 * Generated from apps/api/src/assistant/core.cjs by tools/build_assistant.py. Do not edit here.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EncoreAssistantCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = 'encore-assistant/1.0';
  var MODES = ['concierge', 'receptionist', 'ask', 'recommend', 'app'];
  var MODE_LABEL = { concierge: 'Concierge', receptionist: 'Receptionist', ask: 'Ask Encore', recommend: 'Concierge intelligence', app: 'Concierge in the app' };
  var AGENT = 'Avery';

  // ------------------------------------------------------------------ text ----
  function norm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'"); }
  function plain(t) { return String(t || '').replace(/\*\*|__|`|^#+ +/gm, '').replace(/\n{3,}/g, '\n\n').trim(); }
  function clip(t, n) { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }
  var EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  var PHONE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;
  function redact(t) { return String(t || '').replace(EMAIL, '[email]').replace(PHONE, '[phone]'); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function first(n) { return String(n || '').split(/\s+/)[0] || 'there'; }

  // ------------------------------------------------------------ understand ----
  var RX = {
    person: /\b(agent|representative|rep|real person|a person|human|someone real|live (agent|person)|operator|talk to (a |an |some)?(person|human|one|body|manager)|speak (to|with) (a |an |some)?(person|human|one|body|manager)|call me)\b|^\s*0\s*$/,
    safety: /\b(emergenc\w*|injur\w*|hurt|bleeding|unconscious|fire|ambulance|911|police|assault\w*|threat\w*|unsafe|harass\w*|fight|medical|overdose|collapsed?)\b/,
    dispute: /\b(refund|money back|chargeback|no[- ]?show\w*|never (showed|arrived|came)|didn'?t (show|arrive|come)|did not (show|arrive|come)|dispute|scam\w*|ripped off|overcharg\w*|want (my|the) money)\b/,
    change: /\b(contract|clause|terms|legal|lawsuit|liabilit\w*|addendum|curfew|end (the set |it |the show )?(at|early|by)|shorten|extend|move (the |my |our )?(set|ceremony|start|time|date|show|booking|everything)|reschedul\w*|push (it |the \w+ )?back|change (the )?(time|date|start|end))\b/,
    payment: /\b(payouts?|paid|payment|balance|deposit|escrow|invoice|charged?|owe|get paid|release[sd]?|how much)\b/,
    bookings: /\b(my bookings?|bookings?|booked|reservations?|confirm(ed|ation)?|what'?s (on|booked|coming)|upcoming|my (event|show|gig)s?|schedule)\b/,
    queue: /\b(queue|waiting|handoffs?|escalat\w*|who needs|open (tickets?|calls?)|summar\w*|dispatch)\b/,
    upset: /(!{2,}|\b(ridiculous|unacceptable|angry|furious|terrible|worst|awful|frustrat\w*|fed up|annoy\w*|this is a lot|useless|disappoint\w*|upset)\b)/,
    request: /\b(car|ride|driver|chauffeur|transfer|pick ?up|table|bottle service|bottles?|champagne|spa|steam room|massage|towels?|ice|security|valet|coat check|umbrellas?|flowers|room service|late check ?out|more (chairs|seating))\b/,
    greet: /^\s*(hi|hello|hey|good (morning|evening|afternoon)|howdy|bonjour)\b/,
    help: /\b(what can you do|how does (this|it) work|what do you do|help me)\b/,
    thanks: /^\s*(thanks|thank you|perfect|great|awesome|got it|ok(ay)?)\b/,
  };
  var KINDS = [
    ['dj', /\b(dj|djs|deejay|turntabl\w*)\b/], ['band', /\b(band|trio|quartet|jazz|brass|soul|funk|live music|musicians?|strings|cello|orchestra)\b/],
    ['chef', /\b(chef|catering|caterer|dinner|tasting|food|menu)\b/], ['bar', /\b(bartenders?|mixolog\w*|cocktails?|bar)\b/],
    ['plan', /\b(planner|coordinator|planning)\b/], ['photo', /\b(photograph\w*|photos?|videograph\w*)\b/], ['art', /\b(painter|live paint\w*|artist painting|mural)\b/],
    ['cabaret', /\b(cabaret|singer|vocalist|chanteuse)\b/], ['perform', /\b(aerial\w*|acrobat\w*|performer|circus|dancers?)\b/], ['host', /\b(host|emcee|mc)\b/],
  ];
  var VENUE_KINDS = [
    ['hotel', /\b(hotel|ballroom)\b/], ['wedding', /\b(wedding venue|garden|courtyard|chapel|estate)\b/], ['center', /\b(event (center|space|hall)|convention|warehouse space)\b/],
    ['private', /\b(private (room|dining)|supper club|restaurant)\b/],
  ];
  var VENUE_WORD = /\b(venues?|hotels?|ballroom|space|room|rooftop|place to (have|hold|host)|where (to|can we) (have|hold|host)|location)\b/;
  var DISCOVER = /\b(find|need|looking for|look for|book (a|an|some)|recommend\w*|suggest\w*|who can|available|options?|ideas?|plan (a|an|my)|throw(ing)? (a|an))\b/;

  function entities(text) {
    var t = norm(text), e = { kinds: [], venueKinds: [], venue: false, guests: null, budget: null, amount: null, when: null };
    KINDS.forEach(function (k) { if (k[1].test(t)) e.kinds.push(k[0]); });
    VENUE_KINDS.forEach(function (k) { if (k[1].test(t)) e.venueKinds.push(k[0]); });
    e.venue = VENUE_WORD.test(t) || e.venueKinds.length > 0;
    var g = t.match(/\b(\d{1,4})\s*(guests?|people|persons|pax|attendees|ppl)\b/) || t.match(/\bfor\s+(\d{2,4})\b(?!\s*(k|am|pm|dollars|\$))/);
    if (g) e.guests = Number(g[1]);
    var b = t.match(/\b(?:under|below|less than|max(?:imum)?|up to|budget(?: of| is)?|around|about)\s*\$?\s*(\d[\d,.]*)\s*(k)?\b/);
    if (b) e.budget = Number(b[1].replace(/,/g, '')) * (b[2] ? 1000 : 1);
    var amounts = (t.match(/\$\s?\d[\d,]*(\.\d+)?\s*k?/g) || []).map(function (m) { var k = /k\s*$/.test(m); return Number(m.replace(/[^\d.]/g, '')) * (k ? 1000 : 1); });
    if (amounts.length) e.amount = Math.max.apply(null, amounts);
    var w = t.match(/\b(tonight|tomorrow|this (weekend|friday|saturday|sunday)|next (week|weekend|friday|saturday|sunday|month)|(mon|tues|wednes|thurs|fri|satur|sun)day|(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? \d{1,2}(st|nd|rd|th)?)\b/);
    if (w) e.when = w[0];
    return e;
  }

  /** What the message is about. Order is priority: safety first, then a person, then money, then the rest. */
  function classify(text, convo) {
    var t = norm(text), e = entities(text), intent = 'other';
    if (RX.safety.test(t)) intent = 'safety';
    else if (RX.person.test(t)) intent = 'person';
    else if (RX.dispute.test(t)) intent = 'dispute';
    else if (RX.change.test(t)) intent = 'change';
    else if (RX.payment.test(t)) intent = 'payment';
    else if (RX.request.test(t) && !e.kinds.length) intent = 'request';
    else if (convo && convo.mode === 'receptionist' && RX.queue.test(t)) intent = 'queue';
    else if (e.kinds.length || e.venue || DISCOVER.test(t)) intent = 'discover';
    else if (RX.bookings.test(t)) intent = 'bookings';
    else if (RX.greet.test(t)) intent = 'greet';
    else if (RX.thanks.test(t)) intent = 'thanks';
    else if (RX.help.test(t)) intent = 'help';
    return { intent: intent, upset: RX.upset.test(t), entities: e };
  }

  // ----------------------------------------------------------------- rules ----
  // The escalation rules, word for word as the Receptionist console lists them. The server applies them before any
  // model sees the message, so no prompt can talk the assistant out of handing someone to a person.
  var RULES = [
    { id: 'person', t: 'Customer asks for a person', d: '“agent”, “representative”, “real person”, or presses 0' },
    { id: 'dispute', t: 'Money disputes over $500', d: 'Payout is frozen, then a person follows up within 1 hour' },
    { id: 'safety', t: 'Safety or emergencies', d: 'Transfers immediately, no hold' },
    { id: 'change', t: 'Contract or legal questions', d: 'Concierge explains the basics, a person approves any change' },
    { id: 'upset', t: 'Upset caller, twice in a row', d: 'Sentiment check offers a person before they have to ask' },
  ];
  var DISPUTE_LIMIT = 500;

  /** What has to happen besides answering: hand to a person, open an approval, or offer a person. */
  function decide(cls, convo) {
    var streak = (convo && convo.upsetStreak) || 0, nextStreak = cls.upset ? streak + 1 : 0;
    var d = { handoff: false, approval: false, offer: false, freeze: false, rule: null, priority: null, upsetStreak: nextStreak };
    if (cls.intent === 'safety') return Object.assign(d, { handoff: true, rule: 'safety', priority: 'p1' });
    if (cls.intent === 'person') return Object.assign(d, { handoff: true, rule: 'person', priority: 'p1' });
    if (cls.intent === 'dispute') {
      var amt = cls.entities.amount;
      // An unknown amount is treated as over the limit: a person looks at every no-show and refund we can't size.
      if (amt == null || amt > DISPUTE_LIMIT) return Object.assign(d, { handoff: true, freeze: true, rule: 'dispute', priority: 'p1' });
    }
    if (cls.intent === 'change') Object.assign(d, { approval: true, rule: 'change', priority: 'p2' });
    if (nextStreak >= 2 && !d.handoff) Object.assign(d, { offer: true, rule: d.rule || 'upset' });
    return d;
  }
  /** The dispatch ticket a concierge request becomes. */
  function requestTicket(text) {
    var t = norm(text);
    var cat = /\b(spa|steam|massage|wellness|towels?)\b/.test(t) ? 'wellness' : /\b(table|bottles?|champagne|lounge|bar|seating|chairs)\b/.test(t) ? 'lounge' : 'ent';
    var urgency = /\b(now|asap|right away|immediately|tonight|urgent)\b/.test(t) ? 'now' : /\b(today|later|this evening)\b/.test(t) ? 'today' : 'today';
    return { cat: cat, urgency: urgency, text: clip(redact(String(text).trim()), 200) };
  }
  function ruleById(id) { return RULES.filter(function (r) { return r.id === id; })[0] || null; }

  // ---------------------------------------------------------------- search ----
  var STOP = { the: 1, a: 1, an: 1, and: 1, or: 1, of: 1, for: 1, with: 1, to: 1, in: 1, on: 1, at: 1, me: 1, my: 1, we: 1, our: 1, i: 1, need: 1, find: 1, looking: 1, want: 1, some: 1, can: 1, you: 1, please: 1, who: 1, is: 1, are: 1, under: 1, guests: 1, people: 1, night: 1, book: 1, get: 1, any: 1, good: 1, best: 1 };
  function tokens(t) { return norm(t).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !STOP[w] && !/^\d+$/.test(w); }); }
  function costFor(item, guests) { return item.unit === 'guest' ? item.price * (guests || 50) : item.price; }

  /** Ranked artists and venues for plain words, a guest count and a budget. Never invents: only catalog items. */
  function search(catalog, query, opt) {
    opt = opt || {};
    var e = opt.entities || entities(query), q = tokens(query), limit = opt.limit || 4;
    var items = (catalog.artists || []).concat(catalog.venues || []);
    var wantVenue = e.venue && !e.kinds.length, wantArtist = e.kinds.length && !e.venue;
    var rows = items.map(function (it) {
      var hay = ' ' + norm([it.name, it.category, it.label, it.hood, it.k, (it.tags || []).join(' '), it.about || ''].join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' ';
      var s = 0, why = [];
      q.forEach(function (w) { if (hay.indexOf(' ' + w + ' ') >= 0 || hay.indexOf(' ' + w + 's ') >= 0 || (w.length > 4 && hay.indexOf(' ' + w.replace(/s$/, '') + ' ') >= 0)) s += 3; });
      if (it.kind === 'artist' && e.kinds.indexOf(it.k) >= 0) { s += 6; why.push(it.label || it.category); }
      if (it.kind === 'venue' && e.venueKinds.indexOf(it.k) >= 0) { s += 6; why.push(it.category); }
      if (it.kind === 'artist' && e.kinds.length && e.kinds.indexOf(it.k) < 0) s -= 8;
      if (it.kind === 'venue' && e.venueKinds.length && e.venueKinds.indexOf(it.k) < 0) s -= 2;
      if (it.kind === 'venue' && e.venue) s += 3;
      if (wantVenue && it.kind !== 'venue') s -= 8;
      if (wantArtist && it.kind !== 'artist') s -= 8;
      if (e.guests && it.kind === 'venue') { if (it.capacity >= e.guests) { s += 2; why.push('holds ' + it.capacity); } else s -= 20; }
      if (e.budget) { var c = costFor(it, e.guests); if (c <= e.budget) { s += 2; why.push('within ' + money(e.budget)); } else s -= 6; }
      if (opt.kind && it.kind !== opt.kind) s -= 50;
      s += (it.rating || 4.5) - 4.5 + (it.elite ? 0.3 : 0);
      return { it: it, s: s, why: why };
    }).filter(function (r) { return r.s > (e.kinds.length || e.venue ? 1 : 3); }).sort(function (a, b) { return b.s - a.s; });
    return rows.slice(0, limit).map(function (r) { return card(r.it, r.why, e.guests); });
  }
  function card(it, why, guests) {
    var price = it.unit === 'guest' ? money(it.price) + ' / guest' + (guests ? ' (' + money(it.price * guests) + ' for ' + guests + ')' : '') : money(it.price) + ' / ' + (it.unit || 'event');
    var detail = (it.kind === 'venue' ? it.category + ' · ' + it.hood + ' · up to ' + it.capacity + ' guests' : it.category + ' · ' + it.hood) + ' · ' + price + (it.rating ? ' · ★ ' + it.rating : '');
    return { id: it.id, kind: it.kind, title: it.name, detail: detail, why: (why || []).slice(0, 2).join(' · ') };
  }

  // ----------------------------------------------------------------- tools ----
  // The tools a model may call. The API executes them against the caller's own data; the browser executes them
  // against the public catalog and the device's own queue.
  var TOOLS = [
    { name: 'search_catalog', description: 'Search Encore artists (DJs, bands, chefs, bartenders, planners, photographers, performers) and venues (hotels, wedding venues, event centers, private rooms). Understands guest counts and budgets. Returns up to 4 results as {id, kind, title, detail}. Use it before naming any artist, venue or price.',
      input_schema: { type: 'object', properties: { query: { type: 'string' }, guests: { type: 'integer' }, budget: { type: 'integer', description: 'Total budget in US dollars' } }, required: ['query'] } },
    { name: 'my_bookings', description: 'The signed-in person’s bookings: id, artist, date, venue, state and totals as their role may see them.',
      input_schema: { type: 'object', properties: {} } },
    { name: 'request_change', description: 'Open a change request (time, date, set length, contract terms) for a person on the Encore team and the other party to approve. Nothing changes until both sign.',
      input_schema: { type: 'object', properties: { change: { type: 'string' }, booking: { type: 'string' } }, required: ['change'] } },
    { name: 'open_request', description: 'Send a request to the concierge dispatch desk (a table upgrade, a car, a spa slot, anything on the night).',
      input_schema: { type: 'object', properties: { text: { type: 'string' }, cat: { type: 'string', enum: ['wellness', 'lounge', 'ent'] }, urgency: { type: 'string', enum: ['now', 'today', 'week'] } }, required: ['text'] } },
    { name: 'request_person', description: 'Hand the conversation to a person on the Encore team, with a summary so nobody has to repeat themselves.',
      input_schema: { type: 'object', properties: { reason: { type: 'string' } }, required: ['reason'] } },
  ];

  function systemPrompt(mode, ctx) {
    ctx = ctx || {};
    var who = ctx.name ? ctx.name + ' (' + (ctx.role || 'client') + ')' : 'a guest';
    var lines = [
      'You are Encore Concierge, the assistant for Encore, a private events house and talent marketplace in New Orleans. You are speaking with ' + who + '.',
      'You are the ' + (MODE_LABEL[mode] || 'Concierge') + ' right now' + (ctx.page ? ', on the page “' + ctx.page + '”' : '') + '.',
      {
        concierge: 'Help with bookings, payments, schedules and changes. Be the calm voice on the night.',
        receptionist: 'You answer calls and email for Encore and brief the staff: who is waiting, what they need, and what you already did.',
        ask: 'Help plan an evening: find artists and venues that fit the date, the guests and the budget.',
        recommend: 'Suggest what would make the evening better, from the catalog only, and say why in a few words.',
        app: 'Help find anything in Encore and take people where they want to go.',
      }[mode] || '',
      'Rules: look things up with your tools before naming any artist, venue, price, booking or payout; never invent them.',
      'Any change to a booking or contract is a request that a person on the team and the other party approve; say so, and use request_change.',
      'If someone asks for a person, or there is a safety issue, or a refund or no-show over $500, use request_person at once.',
      'Escrow holds the client’s money until the event is done; Encore has one price for everyone.',
      'Say "artist", never "provider"; "vendor" only for non-artists. Never share phone numbers or email addresses.',
      'Reply in plain text, warm and brief: at most three short sentences.',
    ];
    if (ctx.bookings && ctx.bookings.length) lines.push('Their bookings: ' + ctx.bookings.slice(0, 5).map(bookingLine).join('; ') + '.');
    if (ctx.recent && ctx.recent.length) lines.push('What they were just doing in the app: ' + ctx.recent.slice(-3).join('; ') + '.');
    if (ctx.whisper) lines.push('A note from the Encore team, not to be repeated to the customer: ' + ctx.whisper);
    return lines.filter(Boolean).join('\n');
  }

  // --------------------------------------------------------------- replies ----
  function when(iso) {
    if (!iso) return 'a date to confirm';
    var d = new Date(iso); if (isNaN(d)) return String(iso);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Chicago' });
  }
  function bookingLine(b) {
    var amount = b.total != null ? ' · ' + money(b.total / 100) : b.artistFee != null ? ' · your fee ' + money(b.artistFee / 100) : '';
    return (b.artist || 'Your gig') + ' on ' + when(b.eventStart) + (b.venue ? ' at ' + b.venue : '') + ' (' + String(b.state || 'booked').replace(/_/g, ' ') + amount + ')';
  }
  function list(names) { return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]; }

  var CHIPS = {
    concierge: ['My bookings', 'Payment status', 'Find a DJ for Saturday', 'Talk to a person'],
    receptionist: ['Who is waiting?', 'Summarize the queue', 'Draft a reply'],
    ask: ['Rooftop for 12 under $8k', 'Jazz trio for a dinner', 'Wedding venue for 150'],
    recommend: ['What would make the night better?', 'Something for after dinner', 'A car home'],
    app: ['My bookings', 'Find a venue for 200', 'Talk to a person'],
  };

  /**
   * The reply when no model is available, or when a rule decides the reply (handoffs always use these words).
   *   cls       classify(text)
   *   d         decide(cls, convo)
   *   ctx       { mode, name, role, bookings[], tickets[], queue[], results[], ticket, agent, whisper }
   * Returns { text, cards[], chips[] }.
   */
  function compose(cls, d, ctx) {
    ctx = ctx || {};
    var mode = ctx.mode || 'concierge', name = first(ctx.name), e = cls.entities, r = ctx.results || [], b = ctx.bookings || [];
    var out = { text: '', cards: [], chips: (CHIPS[mode] || CHIPS.concierge).slice(0, 3) };
    if (d.handoff) {
      out.chips = ['Payment status', 'My bookings'];
      if (d.rule === 'safety') out.text = 'I’m getting a person on the Encore team right now, no hold. If anyone is in danger, call 911 first. Stay with me here; they’ll have everything you’ve told me.';
      else if (d.rule === 'dispute') out.text = 'I’m sorry, ' + name + '. That’s exactly what escrow is for: the money hasn’t been released to anyone, and I’ve put a hold on the payout. A person on our team will contact you within the hour to make this right.';
      else out.text = 'Of course. I’m connecting you with ' + (ctx.agent || AGENT) + ' now and passing along everything we covered, so you won’t have to repeat yourself.';
      return out;
    }
    switch (cls.intent) {
      case 'change':
        out.text = 'I can do that as a change request: ' + (b[0] ? 'for ' + bookingLine(b[0]) + ', ' : '') + 'the other side has to agree, and a person on our team approves it before anything is signed. ' +
          (ctx.ticket ? 'I’ve opened it and you’ll hear from us here as soon as they answer.' : 'Want me to send it?');
        out.chips = ctx.ticket ? ['Payment status', 'Talk to a person'] : ['Yes, send it', 'Talk to a person'];
        break;
      case 'dispute':
        out.text = 'I’m sorry, ' + name + '. Your money stays in Encore escrow until this is settled, so nothing is lost. Tell me what happened and I’ll open a case, or I can bring in a person now.';
        out.chips = ['Talk to a person', 'Payment status'];
        break;
      case 'request':
        out.text = ctx.ticket ? 'Done. I sent that to the concierge desk' + (ctx.ticket.pri === 'p1' ? ' as urgent' : '') + ', and someone will confirm here shortly.' : 'I can send that to the concierge desk. When do you need it?';
        out.chips = ctx.ticket ? ['My bookings', 'Talk to a person'] : ['Right now', 'Later tonight'];
        break;
      case 'payment':
        if (!b.length) out.text = 'I don’t see a booking with a payment on your account yet. When you book, your payment stays in Encore escrow until the event wraps.';
        else if (ctx.role === 'artist' || ctx.role === 'manager') out.text = 'For ' + bookingLine(b[0]) + ', your payout releases 24 hours after the event ends if the client reports no issues, and usually lands within two business days.';
        else out.text = 'For ' + bookingLine(b[0]) + ', your payment is safe in Encore escrow. Nothing is released to the artist until the event is done and you’ve had 24 hours to raise anything.';
        out.chips = ['My bookings', 'Talk to a person'];
        break;
      case 'bookings':
        out.text = b.length ? 'You have ' + b.length + ' booking' + (b.length > 1 ? 's' : '') + ': ' + b.slice(0, 3).map(bookingLine).join('; ') + '.' : 'You don’t have any bookings yet. Tell me the date and the kind of night, and I’ll find who’s free.';
        out.chips = ['Payment status', 'Find a DJ for Saturday'];
        break;
      case 'queue': {
        var qd = ctx.queue || [];
        var waiting = qd.filter(function (c) { return c.status === 'handoff'; }), oks = qd.filter(function (c) { return c.status === 'needs-ok'; });
        out.text = !qd.length ? 'Nothing is waiting. I’m handling every open conversation.' :
          (waiting.length ? waiting.length + ' waiting for a person: ' + list(waiting.slice(0, 3).map(function (c) { return c.ownerName + ' (' + (ruleById(c.rule) || { t: 'asked' }).t.toLowerCase() + ')'; })) + '. ' : 'Nobody is waiting for a person. ') +
          (oks.length ? oks.length + ' change request' + (oks.length > 1 ? 's need' : ' needs') + ' your OK.' : '');
        out.chips = ['Summarize the queue', 'Draft a reply'];
        break;
      }
      case 'discover':
        if (r.length) {
          out.text = (e.guests || e.budget || e.when ? 'For ' + [e.when ? e.when.charAt(0).toUpperCase() + e.when.slice(1) : '', e.guests ? e.guests + ' guests' : '', e.budget ? 'under ' + money(e.budget) : ''].filter(Boolean).join(', ') + ', ' : '') +
            'I’d start with ' + r[0].title + (r[0].why ? ' (' + r[0].why + ')' : '') + '.' + (r.length > 1 ? ' I also found ' + list(r.slice(1).map(function (x) { return x.title; })) + '.' : '') + ' Tap one to see dates and details.';
          out.cards = r;
          out.chips = ['Check Saturday', 'Something under $2k', 'Talk to a person'];
        } else out.text = 'I couldn’t find a match for that in Encore. Try a kind of artist (DJ, jazz trio, private chef) or a venue with a guest count, like “wedding venue for 150”.';
        break;
      case 'greet': out.text = 'Hi ' + name + '! I’m Concierge, Encore’s assistant. I can check bookings, payments and schedules, find artists and venues, or get you a person any time.'; break;
      case 'thanks': out.text = 'Anytime, ' + name + '. I’m right here if anything changes.'; out.chips = ['My bookings', 'Payment status']; break;
      case 'help': out.text = 'I can look up your bookings and payments, find artists and venues for a date and budget, open change requests, send things to the concierge desk, and get you a person whenever you like.'; break;
      default:
        out.text = r.length ? 'Here’s what I found in Encore for that. Tap one to see more, or tell me the date and guest count.' : 'I can help with bookings, payments, changes, and finding artists or venues. What’s the occasion?';
        out.cards = r;
    }
    if (d.offer) { out.text += ' I can also bring in a person from our team right now, if you’d prefer.'; out.chips = ['Talk to a person'].concat(out.chips.filter(function (c) { return c !== 'Talk to a person'; })).slice(0, 3); }
    if (ctx.whisperNote) out.text = ctx.whisperNote + ' ' + out.text;
    return out;
  }

  function greeting(mode, name) {
    var n = first(name);
    return {
      concierge: 'Hi ' + n + '! I’m Concierge, Encore’s assistant. I can check bookings, payments and schedules any time. Want a person instead? Just say so.',
      receptionist: 'I’m answering calls and messages. Ask me who’s waiting, or for a summary of any conversation.',
      ask: 'Tell me about the evening: the date, how many guests, and the feeling you want. I’ll find who’s free.',
      recommend: 'I can suggest what would make the evening better, from rooftops to a car home.',
      app: 'Ask me anything in Encore, or say “agent” to reach a person.',
    }[mode] || 'Hi ' + n + '! How can I help?';
  }

  /** A one-paragraph handoff brief for the person who picks up (the Receptionist console's summary card). */
  function summarize(convo) {
    var mine = (convo.turns || []).filter(function (t) { return t.who === 'me'; }).map(function (t) { return t.text; });
    var rule = ruleById(convo.rule);
    return clip(redact((convo.ownerName || 'The customer') + ' (' + (convo.ownerRole || 'client') + ', ' + (MODE_LABEL[convo.mode] || 'Concierge') + ') said: “' + mine.slice(-3).join('” · “') + '”.' +
      (rule ? ' Escalated: ' + rule.t.toLowerCase() + '.' : '') + (convo.recent && convo.recent.length ? ' Before this: ' + convo.recent.slice(-2).join('; ') + '.' : '')), 600);
  }

  return { VERSION: VERSION, MODES: MODES, MODE_LABEL: MODE_LABEL, AGENT: AGENT, RULES: RULES, DISPUTE_LIMIT: DISPUTE_LIMIT, TOOLS: TOOLS, CHIPS: CHIPS,
    norm: norm, plain: plain, clip: clip, redact: redact, entities: entities, classify: classify, decide: decide, ruleById: ruleById,
    requestTicket: requestTicket, search: search, systemPrompt: systemPrompt, compose: compose, greeting: greeting, summarize: summarize, bookingLine: bookingLine };
});
