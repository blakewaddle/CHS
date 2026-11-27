// ==UserScript==
// @name         Call_Handler AIO
// @namespace    blake.jira.tools
// @version      7.0.2-AIO
// @description  Builds the call handler into Jira's own create form: Identify Employee side panel (sets Reporter), profile card, store calls (site concepts, Facility), Previous cases, Global Tickets, default Space and Work Type, and an Internal note / Reply to customer / Both box (with images). A Settings menu next to Create turns each part on or off. All-in-one production build: includes Plugin-Dropdown-Close 1.5.0, Plugin-Field-Lock 1.4.0, Plugin-KAPreview 1.7.0.
// @match        https://lovestravelstops.atlassian.net/*
// @updateURL    https://raw.githubusercontent.com/blakewaddle/CHS/main/CallHandler-AIO.user.js
// @downloadURL  https://raw.githubusercontent.com/blakewaddle/CHS/main/CallHandler-AIO.user.js
// @noframes
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @grant        unsafeWindow
// @run-at       document-start
// @sandbox      JavaScript
// ==/UserScript==

// ┌──────────────────────────────────────────────────────────────────────────────────────────────┐
// │ Call_Handler AIO 7.0.2-AIO: production all-in-one build. Don't edit this file; it's rebuilt from:
// │   Call_Handler 7.0  +  Plugin-Dropdown-Close 1.5.0  +  Plugin-Field-Lock 1.4.0  +  Plugin-KAPreview 1.7.0
// │ Starting values in this build: plugins on at first: Plugin-Dropdown-Close; Preload create form on; Show form when ready off.
// │ Settings sections: Call handler · Create form · Store calls · Closing cases · Knowledge articles (KA Preview) ·
// │   Plugins. Quick fill (test) and Team recorder (debug) are left out of the menu (Quick fill stays off).
// │ Install this INSTEAD OF the separate Call_Handler and Plugin- scripts (not alongside them).
// └──────────────────────────────────────────────────────────────────────────────────────────────┘


// ═══════════════════════════════════════ INDEX ═══════════════════════════════════════
// Call_Handler 7.0 (6.13's code, renumbered as the base of the 7.0 AIO build; no code changes. 6.13: 6.12 + Jira's Reporter box is found in every view of the form and again after each switch
// between full screen and the smaller view: by its known ids (#reporter-field, #react-select-reporter-input), its
// aria-labelledby, or the Reporter label's text, looked up fresh each time (reporterInput / reporterValue); before,
// only #reporter-field was tried, and a view that draws Reporter with another id left it unhooked, so Jira's own list
// opened. A Reporter whose form element was replaced is hooked again. 6.12: 6.11 + the panel's width is added to the create form once, never twice: one widened card at a time, never on top of a card another copy of the Call Handler widened, and the same card kept when Jira's dialog element changes around it (Blake's screenshot: a 360 px empty strip between the panel and the fields); a layout change that is Jira answering the panel's width within 1.5 s of a fit keeps the fit instead of fitting again, so the smaller form stops jumping when a case is open on the side; a second copy of the Call Handler in the tab (e.g. the AIO) is named in an orange note. 6.11: 6.10 + the Reporter search is the call handler's own in every view of the form and every window size: it never hands the click to Jira's own Reporter list any more (6.9 did when the form pulled the cursor away, which in the smaller view left the account unfound); the cursor is put back in the box instead, the box moves beside Jira’s Reporter if it has to, and it is pinned to the screen if it can't be placed; plus spacing for smaller windows: the form isn't forced taller than the window, the results list fits a short window and stays on screen, and side-by-side fields stack when the form is narrow. 6.10: 6.9 + the form's fields are locked while the auto-fill runs (the defaults, a Reporter set from the panel, a store fill): your clicks and keys in the fields are ignored until it's done, and they always unlock again, also after an error, a closed form or 60 s; the Internal note switch is now three buttons, Internal / Reply to customer / Both (Both sends the note, then the reply), the chosen one is filled in, and every new form starts on Internal. 6.9: 6.8 + the Reporter search box works in every layout of the create form: Jira's focus lock can't take the cursor out of it (data-no-focus-lock), it keeps one set of controls however often Jira redraws Reporter, follows Reporter when the layout moves it, closes when the form is minimized, opens its results above Reporter when there's no room below, and if Jira still takes the cursor back it gives way to Jira's own Reporter (list open) for that form; the create form is looked up again each second, preferring the one whose Summary shows. 6.8: 6.7 + the create form minimized, out of full screen or in a smaller window: the Reporter search box is placed by its own position (not the dialog's), the panel is fitted again when the form's layout changes, and a form Jira rebuilds with the same Reporter gets its panel back (profile, site); after the Team default the cursor goes to Summary, not the form's Minimize button; the recorder notes a preload skipped because Create came first, and form layout changes. 6.7: 6.6 + Team: when Jira's Team search answers with nothing, the last letter is typed again once before the try ends; the recorder notes the Preload / Show form switches and whether the preload ran or waited for a case to close. 6.6: 6.5 + Team: Jira's Team search /gateway/api/v1/recommendations is counted, the search is typed one letter at a time with the cursor in the box (never pasted), and the list is only judged once the search for the full text has answered and the options stopped changing. 6.5: waits for Jira's own Team search before "nothing found", types the last letter again if no search ran, waits for a Create a team window to close, clears search text left behind; Team recorder (debug) with Copy / Save log). Find a section by searching its title, e.g. "---------- Reporter:".
// Sections in file order, with their key functions:
//
// CONFIG ............................ every setting you might change: SCHEMA_NAMES, DEFAULT_SPACE / WORK_TYPE /
//                                     TEAM, SIDE_BY_SIDE, HIDE_TEXT, MORE_FIELDS, GLOBAL_TICKETS_*, PREVIOUS_CASES,
//                                     REPLY_*, PRELOAD, HOLD_MAX_MS, DEBUG; STORE: { … } = store-call settings
// Team recorder (debug) ............. rec / recStep (timestamped log, nothing personal), recEl, recTeamPart, recUrl,
//                                     isTeamRequest / watchRequest / teamNet (Jira's Team searches), recObserve;
//                                     switch + export (recSet, recCopy, recSave, ⏺ badge, Alt+Shift+L) under Plugins
// Requests .......................... apiFetch(): every Jira / Assets call (10 s limit, one retry on 429/50x)
// Assets API / Schemas to search .... getWorkspaceId, getSchemas, searchAssets, runAql, getObjectDetails
// Side panel styles ................. injectStyles(): all panel CSS (Jira theme colours), loading box, spinner
// Fitting the panel ................. widen / unwiden (room for the panel; one card at a time, never on top of
//                                     another copy's, 6.12), buildPanel()
// Previous cases .................... casesQuery, loadPreviousCases (Reporter OR Facility, ≥2 subject words)
// Global Tickets .................... searchCases, fetchGlobalTickets, caseItem (row + Add button), loadGlobalTickets
// Store call section ................ showConcepts / updateStoreSection: the location's concept list
// People search ..................... cached(), searchUsers, usersByEmployeeId, makeSearch (the Reporter box's list)
// Reporter (one search, one set) .... reporterInput / reporterValue (Jira's Reporter, found fresh in every view, 6.13),
//                                     hookReporter (our box over Jira's, placed by its own origin(), 6.8; repBoxes /
//                                     followReporterBox / visibleBox: one set of controls per box, every layout, 6.9;
//                                     reclaim / moveBesideReporter / pinFixed: never Jira’s own list, 6.11),
//                                     setReporterAccount = THE one place Reporter
//                                     is set; watchReporter / showReporterProfile (picked from Jira's own list)
// Profile card + Reporter ........... selectUser (panel + People details + Reporter)
// Locations ......................... renderStoreCard (Display Name, Location, District, State), onStoreFilled,
//                                     applyReporter (set by email)
// Jira form helpers ................. sleep, waitFor (errors = "not yet"), setNativeValue (+ input/change events)
// Quick fill (test) ................. quickPaste / responded / quickFill: fill a picker without moving the cursor,
//                                     typing instead for a box that doesn't respond (remembered per session)
//   (same section, below) ........... pageToast; findJiraUser; caseOpen / isCreateForm / createDialog (what counts
//                                     as the create form: Summary + Create button, not a case view); accountEmail;
//                                     fillReporter (Jira's Reporter list); setJiraSelect (any Jira dropdown)
// Linked work items ................. linkIssueInput, addLinkedTicket (Global Tickets "Add": link type + the case)
// "More fields" ..................... fieldWrapper, setMoreOpen, organizeFields / unorganizeFields
// Tidying Jira's form ............... elementsWithText / blockAround (HIDE_TEXT), outerField, pairField + orderPair
//                                     (SIDE_BY_SIDE pairs), linkedOnOneLine, tidyForm, request type switch
// Attaching the panel ............... applyDefaults (core = Space + Work type, then Team; finished), whenFormReady,
//                                     whenDefaultsDone, formCard / cardFor, layoutKey / refitIfMoved / shrinkForMinimized
//                                     (layout changes, 6.8), parkPanel / takeParked (same form back, 6.8), formSettled,
//                                     loading box, attach()
// Reply to customer ................. getReplyText, replySentByPlugin, isFormCreateButton, buildReplyBox,
//                                     injectReplyBox
// "Add Internal Note" ............... isInternal / sendsNote / sendsReply / setNoteMode (one box, three buttons: yellow
//                                     internal note, public reply, or both; 6.10)
// Locking the fields (6.10) ......... lockFields (returns the unlock), releaseFillLocks, fillBlocks (the click / key blocker);
//                                     used by applyDefaults, setReporterAccount and the store fill
// Images on the note / reply ........ addImages, wireImageDrop, placeNoteBox, postNote, postComment,
//                                     postWithServiceDeskAttachments / postWithJiraAttachments
// Sending the reply ................. postReply, sendReply, armReply, handleCreated (after Create: note, then reply),
//                                     isCreateRequest / extractKey / checkCreatedFlag (spotting the new case)
// Show form when ready .............. startHold / endHold / checkHold (form hidden + spinner until set up)
// Preload ........................... preloadCreate / finishPreload (hidden practice open; always closes the form
//                                     it opened unless you ask for it: Create or "c")
// Settings menu ..................... readSetting / writeSetting (cached, synced across tabs), isEnabled, SETTINGS,
//                                     allSettings, buildMenu, openMenu, sizeLikeCreate, placeToggle (next to Create)
// Plugins ........................... pluginKey / pluginSlug, carryOverSwitch (CHS- → Plugin-), sendPluginState,
//                                     pluginSettings (categories; Run buttons last), registerPlugin, pluginRequest,
//                                     runPlugin, signalForm, scanPluginMarks, startPluginHost (noteOtherCopy / warnOtherCopy:
//                                     a second Call Handler copy in the tab, 6.12), pluginReport
//   (same section, below) ........... safely, tick / queueTick (the one page watcher), ourNode / onlyOurs
// STORE CALLS (storeCalls(), merged Store Call Helper) — its own helpers inside:
//   Small helpers ................... norm, isVisible, waitForMatch (options settled), el()
//   Simulated typing ................ setNativeValue (no events), key, insert, typeChar, pasteText, typeInto
//                                     (paste all but the last letter, then type it), retypeLast
//   Store numbers and names ......... parseStoreText, facilityRegex / reporterRegex, pickFacility, conceptType,
//                                     conceptName, bestLabel
//   Jira / Assets API ............... apiFacilities, apiReporters, apiSiteNumber, prefetch, lookup
//   Finding things in Jira .......... findModal, findGlobalCreate, findLabel, fieldBox, fieldWrapper
//   Reporter / Facility ............. setReporter (through setReporterAccount); facilityField, clearFacility,
//                                     openFacilitySearch, setFacility
//   Filling the pop-up .............. fillForm, focusNotes, runJob / runJobSteps (a store call, start to finish)
//   Your main Jira tab .............. claimMain, bringToFront, validJob (≤60 s, known type), onPending
//   The Assets tab .................. readStoreNumber, the banner / Webex push that posts the job
// Start ............................. start(): one page watcher, warm-ups (schemas, Global Tickets), preload timer
//
// Stored settings (Tampermonkey, shared by all Jira tabs):
//   call-handler-enabled · setting:hold-form · setting:quick-fill · setting:preload-create · setting:team-recorder ·
//   setting:webex-push ·
//   setting:facility-autofill · plugin:<Plugin-Name> (each plugin's switch) · store:pending / store:ack /
//   store:mainTab (store-call hand-off between tabs)
//
// Page signals for plugins (on <html> unless said; events go on document, detail = JSON text):
//   data-chs-host ............... the Call Handler is here (its version)
//   data-chs-plugin-<name> ...... a plugin's details (plugin → Call Handler); event callhandler:register
//   data-chs-state-<name> ....... on / off (Call Handler → plugin); event callhandler:state
//   data-chs-run-<name> ......... "run now" for click-and-run plugins; event callhandler:run
//   data-chs-request-<name> ..... a plugin asking for its own switch on / off; event callhandler:request
//   data-chs-form ............... opening / ready (gone when closed); event callhandler:form; the form itself
//                                 is marked data-chs-form-root
//   data-chs-busy ............... a plugin is changing the form (pauses store calls and defaults, 10 s max)
//   data-chs-sends-reply ........ a plugin sends the Reply to customer itself (or a #tm-jira-create-close button)
//   data-chs-preloading ......... the preload's hidden form is open (plugins should leave it alone)
//   callhandler:ready ........... the Call Handler started (plugins that loaded first introduce themselves again)
// ═════════════════════════════════════════════════════════════════════════════════════

(function () {
  'use strict';

  // ---------------- CONFIG ----------------
  const CONFIG = {
    // Extra details in the browser console (F12), for troubleshooting only. Off = the console only gets
    // short problem notes, never names, attributes or what you typed.
    DEBUG: false,
    // Identify Employee searches Jira accounts, the same people Jira's Reporter field lists.
    // Typing an employee ID instead looks the person up in this Assets schema, by email.
    SCHEMA_NAMES: ['People'],
    // Jira account types left out of the results ('app' = bots and integrations).
    HIDE_ACCOUNT_TYPES: ['app'],
    // Results shown at first, and how many more each "Show more" click adds.
    PAGE_SIZE: 8,
    SHOW_MORE_SIZE: 10,
    MIN_CHARS: 2,
    DEBOUNCE_MS: 200,
    // Each schema is searched by its label attribute, found automatically. To also search other
    // attributes, list them per schema, e.g. { People: ['Badge Number'] }.
    EXTRA_SEARCH_ATTRIBUTES: {},
    // Also search any attribute whose name matches these patterns, per schema.
    // People: finds "Employee ID", "Employee Number", "Emp ID", "EmployeeID", etc.
    EXTRA_SEARCH_PATTERNS: {
      People: /^(employee|emp)\s*(id|number|no\.?|#)$/i,
    },
    // Attributes left out of the details list.
    HIDDEN_ATTRIBUTES: ['Key', 'Created', 'Updated'],
    // The picked person's details come from their People record in Assets, matched by email.
    PEOPLE_SCHEMA: 'People',
    // The People attribute holding the email that matches the Jira account.
    PEOPLE_EMAIL_ATTRIBUTE: 'EmailAddress',
    // Employee ID lookups only return People records with an email (so they can be a Reporter).
    PEOPLE_REQUIRE_EMAIL: true,
    // The profile card for a location (Store356 / Rest356 / Tireshop356) shows only these, in this order.
    // name = the account's name, location = the concept (e.g. Love's 356 Arby's). The others are read from
    // that concept's Facility record in Assets, looking in this order:
    //   attrs  = attribute names to use first (as in Assets; spaces/case don't matter),
    //   match  = otherwise, any attribute whose name contains this (e.g. "Site State", "State/Province"),
    //   then the same on records the Facility links to (e.g. its Site or Address record),
    //   fromAddress = for State, read the 2-letter state out of an address ("…, Oklahoma City, OK 73111").
    STORE_CARD_FIELDS: [
      { label: 'Display Name', source: 'name' },
      { label: 'Location', source: 'location' },
      { label: 'District', attrs: ['District Number', 'District'], match: 'district' },
      { label: 'State', attrs: ['State', 'State Code', 'State/Province', 'Province'], match: 'state|province', fromAddress: true },
    ],
    // Shown in the profile card, in this order. attr = Assets attribute name (spaces/case don't matter).
    PEOPLE_FIELDS: [
      { attr: 'DisplayName', label: 'Display Name' },
      { attr: 'EmailAddress', label: 'Email Address' },
      { attr: 'EmployeeCategory', label: 'Employee Category' },
      { attr: 'Title', label: 'Title' },
      { attr: 'EmployeeID', label: 'Employee ID' },
      { attr: 'ManagerName', label: 'Manager Name' },
    ],
    // When the create form opens, set Space and Work Type to these (names exactly as Jira shows them).
    // You can still change them on the form. Set SET_DEFAULTS_ON_OPEN to false to leave Jira's choice.
    SET_DEFAULTS_ON_OPEN: true,
    DEFAULT_SPACE: "Love's Service Management (LSM)",
    DEFAULT_WORK_TYPE: '[System] Incident',
    // Team set when the form opens, if it's empty ('' = leave it). TEAM_SEARCH is what's typed to find it.
    DEFAULT_TEAM: 'Helpdesk (Tier 2)',
    TEAM_SEARCH: 'Helpdesk',
    // The Team box (Jira's people-picker style box: it only searches when keys are pressed).
    TEAM_INPUT: '#react-select-team-input, input[aria-labelledby="customfield_10001-field-label"]',
    // Team list's "nothing found" card ("Create a team to assign work…", with a Create a team button). Never clicked:
    // its button is blocked while the Team default runs, and a Create a team window that opens then is closed (6.4).
    TEAM_EMPTY_STATE: '[data-testid^="issue-field-team.ui.edit-mode.team-picker-empty-state"]',
    TEAM_CREATE_BUTTON: '[data-testid="issue-field-team.ui.edit-mode.team-picker-empty-state.create-team-button"]',
    // How long that card must show for our search, with nothing loading, before the try stops (ms).
    TEAM_EMPTY_MS: 1500,
    // 6.5: that card also shows while Jira's Team search hasn't answered yet. "Found nothing" needs Jira's own Team
    // search to have answered since the typing. No Team search seen after TEAM_NUDGE_MS: the last letter is typed
    // again once; still no answer: the try stops once the card has shown for TEAM_NO_ANSWER_MS (ms).
    TEAM_NUDGE_MS: 1200,
    TEAM_NO_ANSWER_MS: 4000,
    // 6.6: the Team list must stay unchanged this long (ms), with no Team search out, before it's judged (picked from,
    // or "not in the list"). TEAM_WAIT_MS: the longest one try waits for the list (one retype can add 5 s).
    TEAM_SETTLE_MS: 600,
    TEAM_WAIT_MS: 12000,
    // Jira's pickers on the create form.
    SPACE_INPUT: 'input[id^="project-"][role="combobox"]',
    WORK_TYPE_INPUT: 'input[id^="issue-type-picker-"][role="combobox"]',
    // 6.13: Reporter's input by any of its stable hooks (one view may give it the react-select id, as Team's does);
    // if none of these match, reporterInput() finds it from the "Reporter" label.
    REPORTER: {
      input: '#reporter-field, #react-select-reporter-input, input[aria-labelledby~="reporter-field-label"]',
      control: '.fabric-user-picker__control',
      value: '#react-select-reporter-single-value', // 6.13: reporterValue() also takes .fabric-user-picker__single-value in Reporter's control
      option: '[id^="react-select-reporter-option"], .fabric-user-picker__option',
    },
    // "Reply to customer" box under Description. What's typed there is posted as a public, customer-visible
    // comment once the case is created. If a plugin sends the reply itself (it says so with data-chs-sends-reply
    // on <html>, or by adding its Create & Close button, #tm-jira-create-close), the Call Handler leaves the
    // sending to it, so the reply is never posted twice.
    REPLY_FIELD: true,
    REPLY_LABEL: 'Reply to customer',
    REPLY_RETRIES: 4,
    // Three buttons at the top of the Reply to customer box (6.10): Internal (agents only), Reply to customer
    // (the customer sees it) or Both (the internal note, then the reply).
    INTERNAL_NOTE: true,
    NOTE_MODE_LABELS: { internal: 'Internal', public: 'Reply to customer', both: 'Both' },
    // Which mode every new form starts in: true = Internal, false = Reply to customer.
    INTERNAL_NOTE_DEFAULT: true,
    // Images dropped or pasted onto the Internal note / Reply to customer box are attached to the case in the
    // same comment (internal or customer-visible, like the text).
    REPLY_IMAGES: { enabled: true, maxMB: 10, maxCount: 10 },
    // Width of the side panel added to the left of Jira's create form.
    PANEL_WIDTH: 360,
    // Fields moved to the bottom of the create form, inside a "More fields" section that opens on click.
    // Labels exactly as on the form. [] = leave the form as Jira lays it out.
    MORE_FIELDS: ['Request type', 'Description'],
    // Pairs of fields shown side by side on one line (labels as on the form). The second of a pair is shown
    // right after the first even if Jira puts it further down; the other fields keep their order.
    SIDE_BY_SIDE: [['Space', 'Work type'], ['Reporter', 'Team']],
    // Linked work items: its two boxes (link type, work items) side by side on one line.
    LINKED_ON_ONE_LINE: true,
    // Text on the create form to hide (any element whose text contains one of these).
    HIDE_TEXT: [
      'For urgent disruptions, call the Service Desk',
      'Service Desk Phone Number',
      'Required fields are marked with an asterisk',
      'Learn about work types',
      'Associates a team to an issue',
    ],
    // Hide the label row ("Request type*" and "What's this?") above the Request type field.
    HIDE_REQUEST_TYPE_LABEL: true,
    // Jira's "Use request type fields" switch: hidden where it is and shown inside "More fields" instead.
    REQUEST_TYPE_SWITCH_TEXT: 'Use request type fields',
    CREATE_BUTTON: '[data-testid="atlassian-navigation--create-button"]',
    // ─────────── Store calls (merged from Jira Store Call Helper 3.1.1) ───────────
    STORE: {
      // ── Stores ──
      // Reporter type used when a call comes in from the Assets page.
      defaultType: 'Store', // 'Store' | 'Rest' | 'Tireshop' | 'Speedco'

      // Reporter email prefix per type: Store123@..., Rest123@..., Tireshop123@..., Speedco123@...
      reporterPrefix: { Store: 'Store', Rest: 'Rest', Tireshop: 'Tireshop', Speedco: 'Speedco' },

      // How facilities are named. {n} = store number. "Love's 356 (Store)",
      // "Love's 356 Arby's" etc. all match "Love's {n}".
      facilityLabel: "Love's {n}",

      // One store number can have several facilities (store, restaurant, Truck Care).
      // These keywords decide which one each reporter type gets; anything with none of
      // them is the store itself. Add a restaurant brand here if one is missing.
      facilityKeywords: {
        Speedco: ['Speedco'],
        Tireshop: ['Truck Care', 'Tire'],
        Rest: ["Arby's", 'Arbys', "Carl's", "Chester's", "Godfather's", "Hardee's", "McDonald's", 'Subway',
          'Taco', "Wendy's", 'Bojangles', 'Dunkin', "Jersey Mike's", "Moe's", 'Burger', 'Chicken', 'Pizza',
          'Restaurant', 'Rest'],
      },

      // Facilities that are never a caller's site, whatever the type (e.g. CNG fuel sites).
      facilityExclude: ['CNG'],

      // ── Store calls (Assets page → your main Jira tab) ──
      // Starting point for the "Webex call push" switch in Settings: hand the store off as soon as the
      // Assets page (opened by Webex) identifies it. Off = wait for you to click a button on the Assets page.
      autoStart: false,
      // Starting point for the "Auto-fill Facility" switch in Settings: store calls also set the Facility.
      // Off = they set only the Reporter.
      autoFillFacility: false,
      // Seconds to wait (with a Cancel button) before handing off. 0 = immediately.
      autoStartDelaySec: 0,

      // Try to close the Assets tab after handing off (browsers only allow this sometimes).
      closeAssetsTab: true,

      // Bring your main Jira tab to the front when a call is handed to it.
      autoSwitch: true,

      // Don't send the same store again if its Assets page is reloaded within this many seconds.
      reopenGuardSec: 60,

      // Which tabs can take a call: any Jira page (queue, issue, board, ...), but never
      // Confluence (the wiki) or the Assets page the call opened.
      jiraTabPath: /^\/(jira|browse)\//,
      ignoreTabPath: /^\/wiki(\/|$)/,

      // Expected pop-up title. You get a warning if a different form opens.
      requestTypeName: 'Report a Store Issue',

      // ── Filling the pop-up ──
      // After filling, put the cursor here: 'reply' (the Internal note / Reply to customer box) |
      // 'description' | 'summary' | ''
      focusAfter: 'reply',

      // Extra wait (ms) before a store call starts filling a freshly opened form. The call handler
      // already waits until Jira has finished building the form, so this is normally 0.
      startDelayMs: 0,

      // After a search is typed into Reporter/Facility, the script waits until the right
      // option actually shows up. This is the most it waits (ms).
      optionsTimeoutMs: 15000,

      // The right option must stay put this long (ms) before it's clicked, so it never
      // clicks while Jira is still redrawing the list.
      optionsSettleMs: 300,

      // If no matching option has shown after this long (ms), retype the last character
      // once to wake the search up. [] = never.
      nudgeAfterMs: [],

      // How searches go in: 'paste' = paste, then press the last key (fast)
      //                     'type'  = type every character (slower fallback)
      fillMode: 'paste',

      // Pause (ms) between characters when fillMode is 'type'.
      typeDelayMs: 40,

      // Pause (ms) after the Reporter is picked, before starting on Facility.
      afterReporterDelayMs: 0,

      // Pause (ms) after the Facility search box opens, before typing into it.
      beforeTypingDelayMs: 150,

      // ── API lookups (read-only: nothing is ever created through the API) ──
      // Look up the exact facility first, then fill it into the pop-up. false = read the Facility
      // options in the pop-up instead. (The Reporter account is always looked up first: that's the
      // call handler's one Reporter path.)
      useApi: true,

      // Assets object type holding the facilities (e.g. 'Facility'), as named in Assets. '' = any.
      facilityObjectType: '',

      // Only needed if it can't be found on its own.
      assetsWorkspaceId: '',

      // Log extra info to the browser console (F12).
      debug: false,
    },
    // Settings menu next to Jira's Create button. Call handler on = the create form gets the call
    // handler panel; off = Jira's plain form. Your choices are remembered and shared by all Jira tabs.
    TOGGLE_DEFAULT_ON: true,
    // Previous cases on the profile card: the most recently created cases for the location or person.
    PREVIOUS_CASES: {
      max: 5,             // how many are listed ("View all previous cases" opens the full list in Jira)
      forPeople: true,    // also list a person's previous cases (the ones they reported); false = locations only
      // For a location, its cases are the ones its account (e.g. Rest356) reported, or whose Facility is the
      // concept (e.g. Love's 356 Arby's). facilityField is the name of that field in Jira; '' = Reporter only.
      // If Jira won't search the Facility field, the Reporter alone is used.
      facilityField: 'Facility',
    },
    // Global Tickets in the side panel: cases from this Jira filter, showing case number, subject and status.
    // "Preload create form" (switch in Settings, off at first): how long after Jira loads to start, and how long
    // you must have been idle (no clicks or keys) before the hidden practice open runs.
    PRELOAD: { startAfterMs: 4000, idleMs: 2000 },
    // "Show form when ready" (switch in Settings, off at first): the longest the form is kept hidden while the
    // Call Handler sets it up; after this it's shown anyway.
    HOLD_MAX_MS: 10000,
    GLOBAL_TICKETS_FILTER: 11132,
    // Each Global Ticket has an Add button that puts it in the form's "Linked work items", with this link type.
    GLOBAL_TICKETS_LINK_TYPE: 'is child of',
    GLOBAL_TICKETS_MAX: 15,
  };
  // ----------------------------------------

  // With Tampermonkey features turned on, `window` is the script's own copy; Jira's real one is unsafeWindow.
  const PAGE = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;

  const log = (...a) => { try { if (CONFIG.DEBUG || (CONFIG.STORE && CONFIG.STORE.debug)) console.log('[Call_Handler]', ...a); } catch (_) {} };

  // ---------- Team recorder (debug, 6.5) ----------
  // A switch (Settings → General → "Team recorder (debug)", or the Tampermonkey menu; off at first) that records what
  // happens around the Team box, so a Team default that goes wrong can be sent to Claude as evidence. It keeps only
  // event types, which part of the Team box, element ids / data-testids / roles, request paths (ids and query values
  // taken out) with method and status, and the script's own steps. Never typed text (only its length and whether it
  // equals TEAM_SEARCH), option, ticket or note text, names, emails or account ids. Kept in memory only (a reload
  // clears it): Copy log / Save log on the ⏺ badge (bottom left), Alt+Shift+L, or the Tampermonkey menu.
  const REC_KEY = 'setting:team-recorder';
  const REC_MAX = 4000; // newest entries kept
  let recOn = false;
  try { recOn = GM_getValue(REC_KEY, false) === true; } catch (_) { /* storage blocked */ }
  const recLog = [];
  let recUntil = 0; // page requests are recorded until then: 10 s after the last thing seen in or about the Team box
  // Adds one timestamped entry (local time to the millisecond).
  function rec(kind, data = {}) {
    if (!recOn) return;
    try {
      const d = new Date();
      recLog.push({ t: d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0'), kind, ...data });
      if (recLog.length > REC_MAX) recLog.splice(0, recLog.length - REC_MAX);
      if (kind !== 'net') recUntil = Date.now() + 10000;
    } catch (_) { /* never break the page */ }
  }
  // One of the script's own steps ("Team: try 1", "Team: list closed", …).
  const recStep = (msg, data) => rec('step', { msg, ...(data || {}) });
  // The Team default's notes: the console (with DEBUG) and the recorder.
  const teamLog = (msg, data) => { log(msg); recStep(msg, data); };
  // Ids and testids with long numbers and emails taken out.
  const recSafeId = (s) => String(s || '').replace(/[^\s@]+@[^\s@]+/g, '(email)').replace(/\d{5,}/g, '#').slice(0, 90);
  // An element as a selector only (tag, id, data-testid, role, react-select class parts). Never its text.
  function recEl(e) {
    if (!e || !(e instanceof Element)) return e === document ? 'document' : e ? String(e.nodeName || '?') : null;
    let s = e.tagName.toLowerCase();
    if (e.id) s += '#' + recSafeId(e.id);
    const tid = e.getAttribute('data-testid');
    if (tid) s += `[data-testid="${recSafeId(tid)}"]`;
    const role = e.getAttribute('role');
    if (role) s += `[role=${role}]`;
    const parts = [...e.classList].filter((c) => c.includes('__')).slice(0, 2);
    if (parts.length) s += '.' + parts.join('.');
    return s;
  }
  // Which part of the Team box an element is: input, control, list, option, list-notice, empty-card,
  // create-team-button, create-team-window; null when it isn't the Team box.
  function recTeamPart(e) {
    if (!e || !(e instanceof Element)) return null;
    if (e.closest(CONFIG.TEAM_CREATE_BUTTON)) return 'create-team-button';
    if (e.closest(CONFIG.TEAM_EMPTY_STATE)) return 'empty-card';
    if (e.closest(CONFIG.TEAM_INPUT)) return 'input';
    if (e.closest('[id^="react-select-team-option"]')) return 'option';
    if (e.closest('[id^="react-select-team-"]')) return 'list';
    const inp = document.querySelector(CONFIG.TEAM_INPUT);
    const ctl = inp && inp.closest('.fabric-user-picker__control, [class*="-control"]');
    if (ctl && ctl.contains(e)) return 'control';
    const wrap = ctl && ctl.parentElement; // the picker's container: its list can sit beside the control
    if (wrap && wrap.contains(e)) return e.closest('[class*="menu-notice"]') ? 'list-notice' : 'list';
    const dlg = e.closest('[role="dialog"], [aria-modal="true"]');
    if (dlg && isCreateTeamWindow(dlg)) return 'create-team-window';
    return null;
  }
  // Typed text, described without the text: its length and whether it's the Team search (TEAM_SEARCH).
  const recValue = (e) => {
    const v = e && typeof e.value === 'string' ? e.value : '';
    const s = String(CONFIG.TEAM_SEARCH || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return { len: v.length, isSearch: !!v && v.replace(/\s+/g, ' ').trim().toLowerCase() === s };
  };
  // A key without what was typed: named keys (Enter, Tab, Escape, Backspace, arrows) by name, letters as "char".
  const recKey = (e) => (e.key && e.key.length === 1 ? 'char' : e.key || '?') +
    (e.ctrlKey ? '+Ctrl' : '') + (e.altKey ? '+Alt' : '') + (e.shiftKey && !(e.key && e.key.length === 1) ? '+Shift' : '');
  // The Team box is in use: it has the cursor, or the Team default is running.
  const recTeamActive = () => {
    const inp = document.querySelector(CONFIG.TEAM_INPUT);
    try { return (!!inp && document.activeElement === inp) || teamGuardOn(); } catch (_) { return false; }
  };
  // Clicks, keys, typing and the cursor in the Team box (trusted = a real click or key; false = the script's own).
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click', 'keydown', 'beforeinput', 'input', 'change', 'paste', 'focusin', 'focusout']) {
    document.addEventListener(type, (e) => {
      if (!recOn) return;
      try {
        const part = recTeamPart(e.target);
        // Elsewhere, only where the cursor goes while the Team default runs (e.g. to a Create a team button).
        if (!part && !(type === 'focusin' && recTeamActive())) return;
        const d = { type, part: part || 'elsewhere', el: recEl(e.target), trusted: e.isTrusted };
        if (type === 'keydown') d.key = recKey(e);
        if (type === 'input' || type === 'beforeinput') { d.inputType = e.inputType || ''; Object.assign(d, recValue(e.target)); }
        if (type === 'change' || type === 'paste') Object.assign(d, recValue(e.target));
        if (type === 'focusin' || type === 'focusout') d.related = recEl(e.relatedTarget);
        rec('event', d);
      } catch (_) { /* never break the page */ }
    }, true);
  }
  // A request address without anything personal: the path with ids and case keys taken out, and only the query's names.
  function recUrl(url) {
    try {
      const u = new URL(url, location.href);
      const path = u.pathname.split('/').map((s) => (/^\d{3,}$|^[0-9a-f-]{20,}$|[:@%]|^[A-Z][A-Z0-9_]+-\d+$|^[A-Za-z0-9_-]{24,}$/.test(s) ? ':id' : s)).join('/');
      const keys = [...new Set(u.searchParams.keys())];
      return (u.host === location.host ? '' : u.host) + path + (keys.length ? '?' + keys.map((k) => `${k}=…`).join('&') : '');
    } catch (_) { return '(unreadable)'; }
  }
  // Jira's own Team search: a request whose path names teams, or a GraphQL call about teams (analytics, flags and
  // error reporting never count). Used to tell "Jira is still searching" from "Jira found nothing" (6.5).
  const NOT_TEAM_SEARCH = /gasv3|analytics|metal|telemetry|feature-?flag|\/flags?\b|\/xp\/|sentry|segment/i;
  // 6.6: the Team box searches through the people picker's POST /gateway/api/v1/recommendations (no "team" in the path;
  // 6.5 missed it, so it never saw the search go out or answer). It counts when its body asks for teams or names the
  // Team field, or (body unreadable or not saying) while the Team default is typing its search and the Team box has the
  // cursor; never one that leaves teams out.
  const TEAM_RECS = /\/recommendations\/?$/i;
  const TEAM_RECS_BODY = /"includeTeams"\s*:\s*true|"fieldId"\s*:\s*"[^"]*(team|customfield_10001)/i;
  const NO_TEAMS_BODY = /"includeTeams"\s*:\s*false/i;
  const teamBoxHasCursor = () => {
    try { const a = document.activeElement; return !!a && a.matches && a.matches(CONFIG.TEAM_INPUT); } catch (_) { return false; }
  };
  const isTeamRecs = (url) => { try { return TEAM_RECS.test(new URL(url, location.href).pathname); } catch (_) { return false; } };
  function isTeamRequest(url, body) {
    try {
      const p = new URL(url, location.href).pathname;
      if (NOT_TEAM_SEARCH.test(p)) return false;
      if (TEAM_RECS.test(p)) {
        const b = typeof body === 'string' ? body.slice(0, 4000) : '';
        return TEAM_RECS_BODY.test(b) || (!NO_TEAMS_BODY.test(b) && teamNet.typing > 0 && teamBoxHasCursor());
      }
      if (/team/i.test(p)) return true;
      return /graphql/i.test(p) && typeof body === 'string' && /team/i.test(body.slice(0, 4000));
    } catch (_) { return false; }
  }
  // Jira's Team searches: the ones still out (by start time), when the last one started, and the start time of the
  // newest one that has answered (so a search sent before the typing never counts as answering it).
  // answeredAt (6.6): when the newest one answered. typing (6.6): the Team default is typing / waiting on its search.
  const teamNet = { out: new Set(), lastStart: 0, answeredStart: 0, answeredAt: 0, typing: 0 };
  // Team searches still out. One that never settles stops counting after 15 s, so it can't hold up later forms.
  const teamSearchesOut = () => {
    let n = 0;
    for (const t of teamNet.out) { if (Date.now() - t.at < 15000) n++; else teamNet.out.delete(t); }
    return n;
  };
  // Called as a page request starts; returns the function to call with its status when it ends.
  function watchRequest(method, url, body) {
    const team = isTeamRequest(url, body);
    const t0 = Date.now();
    const mark = { at: t0 };
    if (team) { teamNet.out.add(mark); teamNet.lastStart = t0; }
    const recs = team && isTeamRecs(url); // the Team box's own search (6.6)
    if (recs) recStep('Team: Jira’s Team search (recommendations) went out', { method: String(method || 'POST').toUpperCase() });
    const want = recOn && (team || t0 < recUntil);
    let op = '';
    if (want && typeof body === 'string' && /graphql/i.test(String(url))) {
      try { op = String(JSON.parse(body).operationName || '').slice(0, 60); } catch (_) { /* not JSON */ }
    }
    let ended = false;
    return (status) => {
      if (ended) return;
      ended = true;
      if (team) {
        teamNet.out.delete(mark);
        // Only a real answer counts (6.6): a failed or cancelled search ('failed', 0) never says "the list is final".
        if (typeof status === 'number' && status > 0) { teamNet.answeredStart = Math.max(teamNet.answeredStart, t0); teamNet.answeredAt = Date.now(); }
      }
      if (recs) recStep('Team: Jira’s Team search (recommendations) answered', { status, ms: Date.now() - t0 });
      if (want) rec('net', { method: String(method || 'GET').toUpperCase(), url: recUrl(url), status, ms: Date.now() - t0, team, ...(op ? { op } : {}) });
    };
  }
  // DOM changes around the Team box (its list, options, notices, the empty card), dialogs opening and closing, and
  // the Team box's aria-expanded / aria-busy. Counted per change, so a redrawn list is one line.
  let recObs = null;
  function recObserve() {
    if (!recOn || recObs) return;
    const r = document.documentElement;
    if (!r) { setTimeout(recObserve, 50); return; }
    const SEL = `${CONFIG.TEAM_INPUT}, [id^="react-select-team-"], ${CONFIG.TEAM_EMPTY_STATE}, [role="dialog"], [aria-modal="true"], ` +
      '[class*="menu-notice"], [role="option"], [role="listbox"]';
    recObs = new MutationObserver((muts) => {
      if (!recOn) return;
      try {
        const counts = {};
        const active = recTeamActive();
        for (const m of muts) {
          if (m.type === 'attributes') {
            if (m.target.matches && m.target.matches(CONFIG.TEAM_INPUT)) {
              rec('dom', { op: 'attr', el: recEl(m.target), attr: m.attributeName, value: m.target.getAttribute(m.attributeName) });
            }
            continue;
          }
          for (const [op, list] of [['added', m.addedNodes], ['removed', m.removedNodes]]) {
            for (const n of list) {
              if (n.nodeType !== 1 || (n.closest && n.closest('[id^="bk-"], [id^="tm-"]'))) continue; // never our own UI
              const found = n.matches(SEL) ? [n, ...n.querySelectorAll(SEL)] : [...n.querySelectorAll(SEL)];
              for (const x of found) {
                if (x.matches('[role="dialog"], [aria-modal="true"]')) {
                  const kind = x.querySelector(SUMMARY) ? 'create form' : isCreateTeamWindow(x, true) ? 'create-team window' : 'other dialog';
                  rec('dialog', { op, what: kind, el: recEl(x) });
                  continue;
                }
                let part = recTeamPart(x);
                if (!part && !active) continue; // another picker's list, nothing to do with Team
                if (!part) part = x.matches('[class*="menu-notice"]') ? 'list-notice' : x.matches('[role="option"]') ? 'option' : 'list';
                if (part === 'list-notice') {
                  const c = String(x.className || '');
                  part += /loading/i.test(c) ? '(loading)' : /no-options/i.test(c) ? '(no-options)' : '';
                }
                const k = `${op} ${part}`;
                counts[k] = (counts[k] || 0) + 1;
              }
            }
          }
        }
        if (Object.keys(counts).length) rec('dom', { changes: counts });
      } catch (_) { /* never break the page */ }
    });
    recObs.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'aria-busy'] });
  }

  // ---------- Requests ----------
  // Every request the script makes to Jira goes through here. A time limit means a slow or stuck request
  // can never leave a lookup "Loading…" (or a store call "busy") forever. Lookups get one quiet retry if
  // Jira is briefly busy or unreachable; posting a comment is never retried here (see sendReply).
  const RETRY_STATUS = [429, 502, 503, 504];
  async function apiFetch(url, opts = {}, { timeout = 10000, retries = 1 } = {}) {
    for (let attempt = 0; ; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), timeout);
      try {
        const res = await fetch(url, { ...opts, signal: ctl.signal });
        if (attempt < retries && RETRY_STATUS.includes(res.status)) {
          const after = Number(res.headers.get('Retry-After'));
          await sleep(after > 0 ? Math.min(after * 1000, 2000) : 600);
          continue;
        }
        return res;
      } catch (err) {
        if (attempt < retries) { await sleep(600); continue; }
        const timedOut = !!err && err.name === 'AbortError';
        const e = new Error(timedOut ? 'Jira took too long to answer' : 'couldn’t reach Jira');
        e.timeout = timedOut;
        throw e;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  const ID = 'bk-ch';
  const PANEL_ID = 'bk-ch-panel';
  const state = { selected: null, attrs: [] }; // selected = { user, label } (a Jira account)
  let workspaceIdPromise = null;
  let ui = null; // the panel currently attached to the create form
  // 6.8: the panel of a create form Jira took off the page (minimized, or redrawn for another layout), kept so the
  // same form gets it back: { ui, selected, attrs, reporter, at }. Only when its person is what Reporter showed.
  let parked = null;
  let seenReporter = ''; // what the open form's Reporter showed at the last update
  let lastCreatedAt = 0; // when the last case was created (its form closing is never kept)

  // ---------- Assets API ----------
  const jsonHeaders = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Atlassian-Token': 'no-check',
  };

  function getWorkspaceId() {
    if (!workspaceIdPromise) {
      workspaceIdPromise = apiFetch('/rest/servicedeskapi/assets/workspace', {
        credentials: 'include',
        headers: { Accept: 'application/json', 'X-ExperimentalApi': 'opt-in' },
      })
        .then((r) => {
          if (!r.ok) throw new Error('Workspace lookup failed (' + r.status + ')');
          return r.json();
        })
        .then((d) => {
          const id = d && d.values && d.values[0] && d.values[0].workspaceId;
          if (!id) throw new Error('No Assets workspace found');
          return id;
        })
        .catch((e) => {
          workspaceIdPromise = null;
          throw e;
        });
    }
    return workspaceIdPromise;
  }

  // ---------- Schemas to search ----------
  let schemasPromise = null;

  // Looks up the schemas named in SCHEMA_NAMES. Returns { found: [{id, name}], missing: [names] }.
  function getSchemas() {
    if (!schemasPromise) {
      schemasPromise = (async () => {
        const r = await apiFetch(`${await assetsBase()}/objectschema/list?maxResults=100`, {
          credentials: 'include',
          headers: jsonHeaders,
        });
        if (!r.ok) throw new Error('Could not load schemas (' + r.status + ')');
        const d = await r.json();
        const all = d.values || d || [];
        const found = [], missing = [];
        for (const want of CONFIG.SCHEMA_NAMES) {
          const w = want.trim().toLowerCase();
          const hit = all.find((x) => (x.name || '').trim().toLowerCase() === w) ||
            all.find((x) => (x.name || '').trim().toLowerCase().startsWith(w));
          if (hit) found.push({ id: hit.id, name: hit.name, want });
          else missing.push(want);
        }
        if (!found.length) throw new Error(`No schemas named ${CONFIG.SCHEMA_NAMES.join(' or ')} were found`);
        if (missing.length) console.warn('[Call_Handler] Schemas not found:', missing.join(', '));
        return { found };
      })().catch((e) => {
        schemasPromise = null;
        throw e;
      });
    }
    return schemasPromise;
  }

  // The attributes to search in a schema: its label attribute(s), plus extras from CONFIG
  // that actually exist in the schema (so a wrong name can't break the whole search).
  const attrCache = {};
  const NUMERIC_TYPES = [1, 3]; // Assets default types: 1 = Integer, 3 = Double

  function forSchema(map, schema) {
    const k = Object.keys(map).find((x) => x.toLowerCase() === (schema.name || '').toLowerCase());
    return k ? map[k] : null;
  }

  function getSearchAttributes(schema) {
    if (!attrCache[schema.id]) {
      attrCache[schema.id] = (async () => {
        let list = null;
        try {
          const r = await apiFetch(`${await assetsBase()}/objectschema/${schema.id}/attributes`, {
            credentials: 'include',
            headers: jsonHeaders,
          });
          if (r.ok) list = await r.json();
        } catch (e) { /* fall back below */ }

        const picked = new Map(); // name -> { name, numeric }
        const add = (a) => {
          if (!a || !a.name || picked.has(a.name.toLowerCase())) return;
          const numeric = a.type === 0 && a.defaultType && NUMERIC_TYPES.includes(a.defaultType.id);
          picked.set(a.name.toLowerCase(), { name: a.name, numeric: !!numeric });
        };

        const extras = forSchema(CONFIG.EXTRA_SEARCH_ATTRIBUTES, schema) || [];
        const pattern = forSchema(CONFIG.EXTRA_SEARCH_PATTERNS, schema);
        if (Array.isArray(list)) {
          for (const a of list) if (a.label) add(a);
          for (const a of list) {
            if (extras.some((x) => x.toLowerCase() === (a.name || '').toLowerCase())) add(a);
            else if (pattern && pattern.test((a.name || '').trim())) add(a);
          }
        } else {
          for (const x of extras) add({ name: x });
        }
        if (!picked.size) add({ name: 'Name' });

        const out = [...picked.values()];
        // People without an email can't be a Reporter, so leave them out of the results.
        if (CONFIG.PEOPLE_REQUIRE_EMAIL && norm(schema.want) === norm(CONFIG.PEOPLE_SCHEMA) && Array.isArray(list)) {
          const emailAttr = list.find((a) => norm(a.name) === norm(CONFIG.PEOPLE_EMAIL_ATTRIBUTE));
          if (emailAttr) out.require = emailAttr.name;
        }
        log('Searching', schema.name, 'by:', out.map((x) => x.name).join(', '),
          out.require ? `(only records with ${out.require})` : '');
        return out;
      })();
    }
    return attrCache[schema.id];
  }

  const assetsBase = async () => `/gateway/api/jsm/assets/workspace/${await getWorkspaceId()}/v1`;

  // Searches the schemas for `term`. withAttrs = also return each object's attributes ({ obj, attrs }).
  async function searchAssets(term, startAt = 0, max = CONFIG.PAGE_SIZE, onlySchema = null, withAttrs = false) {
    const safe = term.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    // Typing an object key (e.g. FAC-123) finds that record directly, like the schema search does.
    const isKey = /^[A-Z][A-Z0-9]*-\d+$/i.test(term.trim());
    const { found: allFound } = await getSchemas();
    const found = onlySchema ? allFound.filter((x) => norm(x.want) === norm(onlySchema)) : allFound;
    if (!found.length) throw new Error(`The ${onlySchema} schema wasn’t found`);
    const clauses = await Promise.all(found.map(async (schema) => {
      const attrs = await getSearchAttributes(schema);
      const isNumber = /^\d+(\.\d+)?$/.test(term.trim());
      const parts = [];
      for (const a of attrs) {
        const name = `"${a.name.replace(/"/g, '\\"')}"`;
        if (a.numeric) { if (isNumber) parts.push(`${name} = ${term.trim()}`); }
        else parts.push(`${name} like "${safe}"`);
      }
      if (isKey) parts.push(`Key = "${safe.toUpperCase()}"`);
      const must = attrs.require ? ` AND "${attrs.require.replace(/"/g, '\\"')}" IS NOT EMPTY` : '';
      return parts.length ? `(objectSchemaId = ${schema.id} AND (${parts.join(' OR ')})${must})` : null;
    }));
    const aql = clauses.filter(Boolean).join(' OR ');
    if (!aql) return { values: [], more: false };
    return runAql(aql, { startAt, max, withAttrs });
  }

  // Runs an Assets query. withAttrs = each result is { obj, attrs } with named attributes, in the same
  // request (falls back to a separate attributes lookup if Assets doesn't include the names).
  async function runAql(aql, { startAt = 0, max = 5, withAttrs = false } = {}) {
    const extra = withAttrs ? 'includeAttributes=true&includeTypeAttributes=true' : 'includeAttributes=false';
    const r = await apiFetch(`${await assetsBase()}/object/aql?startAt=${startAt}&maxResults=${max}&${extra}`, {
      method: 'POST',
      credentials: 'include',
      headers: jsonHeaders,
      body: JSON.stringify({ qlQuery: aql }),
    });
    if (!r.ok) throw new Error('Assets lookup failed (' + r.status + ')');
    const d = await r.json();
    const objs = d.values || [];
    const more = d.isLast === false || d.hasMoreResults === true ||
      (d.isLast === undefined && typeof d.total === 'number' ? startAt + objs.length < d.total : objs.length === max);
    if (!withAttrs) return { values: objs, more };
    const names = {};
    for (const t of d.objectTypeAttributes || []) names[t.id] = t.name;
    const values = await Promise.all(objs.map(async (obj) => {
      const raw = obj.attributes || [];
      const named = raw.every((a) => (a.objectTypeAttribute && a.objectTypeAttribute.name) || names[a.objectTypeAttributeId]);
      if (!raw.length || !named) return { obj, attrs: await getObjectAttributes(obj.id) };
      return { obj, attrs: mapAttributes(raw, names) };
    }));
    return { values, more };
  }

  function mapAttributes(list, names = {}) {
    return (list || [])
      .map((a) => ({
        name: (a.objectTypeAttribute && a.objectTypeAttribute.name) || names[a.objectTypeAttributeId] || '',
        value: (a.objectAttributeValues || [])
          .map((v) => v.displayValue || v.value || (v.referencedObject && v.referencedObject.label) || '')
          .filter(Boolean)
          .join(', '),
      }))
      .filter((a) => a.name && a.value && !CONFIG.HIDDEN_ATTRIBUTES.includes(a.name));
  }

  // An Assets record's attributes, plus the ids of records it links to (e.g. a Facility's Site).
  async function getObjectDetails(objectId) {
    const r = await apiFetch(`${await assetsBase()}/object/${objectId}/attributes`, { credentials: 'include', headers: jsonHeaders });
    if (!r.ok) throw new Error('Could not load details (' + r.status + ')');
    const raw = (await r.json()) || [];
    const links = [];
    for (const a of raw) {
      for (const v of a.objectAttributeValues || []) {
        const ref = v.referencedObject;
        if (ref && ref.id && !links.some((l) => l.id === String(ref.id))) {
          links.push({ id: String(ref.id), via: (a.objectTypeAttribute && a.objectTypeAttribute.name) || '' });
        }
      }
    }
    return { attrs: mapAttributes(raw), links };
  }

  async function getObjectAttributes(objectId) {
    const r = await apiFetch(`${await assetsBase()}/object/${objectId}/attributes`, {
      credentials: 'include',
      headers: jsonHeaders,
    });
    if (!r.ok) throw new Error('Could not load details (' + r.status + ')');
    return mapAttributes(await r.json());
  }

  // ---------- Icons ----------
  const ICON = {
    search: '<svg fill="none" viewBox="-4 -4 24 24" aria-hidden="true"><path fill="currentcolor" fill-rule="evenodd" d="M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M1 7a6 6 0 1 1 10.74 3.68l3.29 3.29-1.06 1.06-3.29-3.29A6 6 0 0 1 1 7" clip-rule="evenodd"/></svg>',
    avatar: `<svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#cfe8ff"/>
      <path d="M0 62 28 24l14 18 14-26 30 46H0z" fill="#8b7468"/>
      <path d="M28 24l-6 8 6-2 4 5zM56 16l-7 13 7-4 5 6z" fill="#fff"/>
      <path d="M0 58c20-8 40-6 60 0s30 4 40 0v42H0z" fill="#4caf50"/>
      <path d="M56 100c-6-14 4-22 14-30 6-5 4-8-4-8 12 0 16 4 8 12-10 9-14 16-8 26z" fill="#555"/>
      <path d="M62 100c-3-12 3-18 9-24" stroke="#fff" stroke-width="1" stroke-dasharray="3 3" fill="none"/>
      <path d="M18 80l5-12 5 12zM26 86l5-12 5 12zM80 84l4-10 4 10z" fill="#9be15d"/>
    </svg>`,
  };

  // ---------- Side panel styles (follow Jira's theme colours) ----------
  function injectStyles() {
    if (document.getElementById(ID + '-css')) return;
    const css = document.createElement('style');
    css.id = ID + '-css';
    const P = '.bk-ch-ui'; // shared look for the side panel and the Reporter results list
    css.textContent = `
      .bk-ch-ui { color:var(--ds-text, #172b4d); font:14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      /* The call handler's search box, placed over Jira's Reporter while you search */
      #bk-ch-rep-input { position:absolute; z-index:601; box-sizing:border-box; margin:0; padding:0 12px 0 36px;
        border:2px solid var(--ds-border-focused, #388bff); border-radius:4px; outline:none;
        background:var(--ds-background-input-pressed, var(--ds-background-input, #fff)) no-repeat 10px 50% / 16px 16px;
        color:var(--ds-text, #172b4d); font:14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        -webkit-appearance:none; appearance:none; }
      #bk-ch-rep-input[hidden] { display:none; }
      #bk-ch-rep-input::placeholder { color:var(--ds-text-subtlest, #626f86); }
      #bk-ch-rep-input::-webkit-search-cancel-button { -webkit-appearance:none; }
      #bk-ch-rep-list { position:absolute; z-index:600; margin:0; max-height:min(360px, 45vh); overflow-y:auto; }
      /* Reporter results: black background */
      #bk-ch-rep-list.ch-results { background:#101214 !important; border-color:#2c333a !important; color:#dee4ea;
        box-shadow:0 12px 28px rgba(0,0,0,.55) !important; }
      #bk-ch-rep-list .ch-item:hover, #bk-ch-rep-list .ch-item.active { background:#22272b !important; }
      #bk-ch-rep-list .ch-item.active { box-shadow:inset 3px 0 0 #579dff !important; }
      #bk-ch-rep-list .ch-uname small, #bk-ch-rep-list .ch-msg { color:#9fadbc !important; }
      #bk-ch-rep-list .ch-uname b { color:#fff; }
      #bk-ch-rep-list .ch-uavatar { background:#2c333a !important; }
      #bk-ch-rep-list .ch-chip { color:#9fadbc !important; border-color:#38414a !important; }
      #bk-ch-rep-list .ch-more { color:#579dff !important; }
      #bk-ch-rep-list .ch-more:hover { background:#22272b !important; }
      [data-bk-flex] { display:flex !important; flex-flow:row wrap !important; column-gap:16px !important; }
      [data-bk-flex] > * { flex:1 1 100%; min-width:0; }
      /* 6.11: a pair stacks (one field per line) when the form is too narrow for two 220px fields */
      [data-bk-flex] > [data-bk-half] { flex:1 1 calc(50% - 8px) !important; min-width:220px !important; margin-top:8px !important; }
      /* Linked work items: link type and work items on one line (anything else in the field keeps its own line). */
      [data-bk-linkrow] { display:flex !important; flex-flow:row wrap !important; gap:8px !important; align-items:flex-start !important; }
      [data-bk-linkrow] > * { flex:1 1 100%; min-width:0; }
      [data-bk-linkrow] > [data-bk-linktype] { flex:0 0 calc(38% - 4px) !important; min-width:160px !important; }
      [data-bk-linkrow] > [data-bk-linkitems] { flex:1 1 calc(62% - 4px) !important; min-width:200px !important; }
      /* Comfort tweaks on the create form while the call handler is on */
      .bk-ch-wide .fabric-user-picker__control { width:100% !important; max-width:none !important; }
      .bk-ch-wide [data-bk-flex] > *:not([data-bk-half]) { margin-top:4px; }
      .bk-ch-wide #tm-jira-reply { margin-top:20px !important; }
      .bk-ch-wide #tm-jira-reply textarea:not(.bk-n-text) { min-height:140px; font-size:14px !important; line-height:1.5 !important;
        padding:10px 12px !important; border-radius:6px !important; }
      .bk-ch-wide #tm-jira-reply > label { font-size:12px !important; }
      [data-bk-hide] { display:none !important; }
      /* Internal / Reply to customer / Both: three buttons at the top of the box (6.10). The chosen one is filled in. */
      #tm-jira-reply .bk-n-row { display:flex; align-items:stretch; gap:6px; margin:0 0 8px; }
      #tm-jira-reply .bk-n-opt { flex:1 1 0; padding:7px 10px; border:2px solid var(--ds-border-input, #8590a2); border-radius:6px;
        background:var(--ds-background-neutral, #f1f2f4); color:var(--ds-text-subtle, #44546f); cursor:pointer;
        font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size:13px; font-weight:600; }
      #tm-jira-reply .bk-n-opt:hover { background:var(--ds-background-neutral-hovered, #dcdfe4); }
      #tm-jira-reply .bk-n-opt:focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:2px; }
      #tm-jira-reply .bk-n-opt[aria-checked="true"] { color:#fff; border-color:rgba(9,30,66,.6); cursor:default;
        box-shadow:0 2px 6px rgba(9,30,66,.45); }
      #tm-jira-reply .bk-n-opt[aria-checked="true"]::before { content:"\\2713\\00a0"; }
      #tm-jira-reply .bk-n-opt[data-val="internal"][aria-checked="true"] { background:#946800; color:#fff; }
      #tm-jira-reply .bk-n-opt[data-val="public"][aria-checked="true"] { background:#0c66e4; color:#fff; }
      #tm-jira-reply .bk-n-opt[data-val="both"][aria-checked="true"] { background:#6e5dc6; color:#fff; }
      #tm-jira-reply .bk-n-body { display:flex; flex-direction:column; gap:4px; }
      /* Internal = only the note box, Reply to customer = only the reply box, Both = the reply box and the note box */
      #tm-jira-reply[data-mode="internal"] > :not(.bk-n-row):not(.bk-n-body):not(.bk-att) { display:none !important; }
      #tm-jira-reply[data-mode="public"] > .bk-n-body { display:none !important; }
      #tm-jira-reply[data-mode="both"] > .bk-n-body { margin-top:10px; }
      /* While the auto-fill runs (6.10) */
      html.bk-ch-filling [role="dialog"], html.bk-ch-filling [role="dialog"] * { cursor:progress !important; }
      #tm-jira-reply .bk-n-body label { font:600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color:var(--ds-text-subtle, #44546f); }
      #tm-jira-reply .bk-n-body textarea { width:100%; box-sizing:border-box; min-height:140px; resize:vertical;
        padding:10px 12px; border:1px solid var(--ds-border-warning, #cf9f02); border-radius:6px;
        background:var(--ds-background-warning, #fff7d6); color:var(--ds-text, #172b4d);
        font:14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      #tm-jira-reply .bk-n-body textarea:focus { outline:none; border-color:var(--ds-border-focused, #388bff);
        box-shadow:0 0 0 1px var(--ds-border-focused, #388bff); }
      #tm-jira-reply .bk-n-body textarea::placeholder { color:var(--ds-text-subtlest, #626f86); }
      #tm-jira-reply .bk-n-hint { font-size:11px; color:var(--ds-text-subtlest, #626f86);
        font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      /* Images dropped or pasted onto the box */
      #tm-jira-reply.bk-drop { outline:2px dashed var(--ds-border-focused, #388bff); outline-offset:4px; border-radius:6px; }
      #tm-jira-reply .bk-att { margin-top:6px; font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      #tm-jira-reply .bk-att-hint { font-size:11px; color:var(--ds-text-subtlest, #626f86); }
      #tm-jira-reply .bk-att-list { list-style:none; margin:6px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:8px; }
      #tm-jira-reply .bk-att-list:empty { display:none; }
      #tm-jira-reply .bk-att-item { position:relative; width:84px; }
      #tm-jira-reply .bk-att-item img { display:block; width:84px; height:64px; object-fit:cover; border-radius:6px;
        border:1px solid var(--ds-border, #dcdfe4); background:var(--ds-background-neutral, #f1f2f4); }
      #tm-jira-reply .bk-att-name { display:block; margin-top:2px; font-size:11px; color:var(--ds-text-subtle, #44546f);
        overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      #tm-jira-reply .bk-att-x { position:absolute; top:-6px; right:-6px; width:20px; height:20px; padding:0; border:0;
        border-radius:50%; background:var(--ds-background-neutral-bold, #44546f); color:#fff; font:700 12px/20px sans-serif; cursor:pointer; }
      #tm-jira-reply .bk-att-x:focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:1px; }
      #bk-ch-more .bk-ch-proxy { display:flex; align-items:center; gap:8px; margin:10px 0 2px; cursor:pointer;
        font:14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:var(--ds-text, #172b4d); }
      #bk-ch-more .bk-ch-proxy input { width:16px; height:16px; margin:0; accent-color:var(--ds-background-brand-bold, #0c66e4); }
      html:not(.bk-ch-more-open) #bk-ch-more .bk-ch-proxy { display:none; }
      [data-bk-flex] > #bk-ch-more { order:998; }
      [data-bk-flex] > [data-bk-moved] { order:999; }
      html:not(.bk-ch-more-open) [data-bk-moved] { display:none !important; }
      #bk-ch-more { margin:16px 0 4px; border-top:1px solid var(--ds-border, #dcdfe4); padding-top:12px; }
      #bk-ch-more button { display:flex; align-items:center; gap:8px; padding:6px 8px; margin-left:-8px; border:0;
        border-radius:4px; background:none; color:var(--ds-text, #172b4d); cursor:pointer;
        font:600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      #bk-ch-more button:hover { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      #bk-ch-more button:focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:2px; }
      #bk-ch-more .chev { display:inline-block; transition:transform .15s; color:var(--ds-icon-subtle, #626f86); }
      html.bk-ch-more-open #bk-ch-more .chev { transform:rotate(90deg); }
      #bk-ch-more small { font-weight:400; color:var(--ds-text-subtlest, #626f86); }
      @media (prefers-reduced-motion: reduce) { #bk-ch-more .chev { transition:none; } }
      .bk-ch-wide { position:relative !important;
        min-height:min(640px, calc(100vh - 240px)) !important; } /* 6.11: room for Jira's header and footer in a short window */
      /* The loading box: the panel's column, with a small spinner, until the panel itself is ready. */
      #${LOADING_ID} { position:absolute; top:0; left:0; bottom:0; width:${CONFIG.PANEL_WIDTH}px; z-index:1; box-sizing:border-box;
        display:flex; align-items:center; justify-content:center;
        background:var(--ds-surface-sunken, #f7f8f9); border-right:1px solid var(--ds-border, #dcdfe4); }
      #${LOADING_ID} .bk-ch-spin { width:28px; height:28px; box-sizing:border-box; border-radius:50%;
        border:3px solid var(--ds-border, #dcdfe4); border-top-color:var(--ds-icon-brand, #0c66e4);
        animation:bk-ch-spin .8s linear infinite; }
      @keyframes bk-ch-spin { to { transform:rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { #${LOADING_ID} .bk-ch-spin { animation-duration:2.4s; } }
      #${PANEL_ID} { position:absolute; top:0; left:0; bottom:0; width:${CONFIG.PANEL_WIDTH}px; overflow-y:auto; z-index:1;
        box-sizing:border-box; padding:20px 16px; display:flex; flex-direction:column; gap:16px;
        background:var(--ds-surface-sunken, #f7f8f9); border-right:1px solid var(--ds-border, #dcdfe4);
        color:var(--ds-text, #172b4d); font:14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      ${P} * { box-sizing:border-box; }
      /* Cards keep their full height; the panel scrolls instead of squashing them. */
      #${PANEL_ID} > * { flex:none; }
      ${P} h2 { display:flex; align-items:center; gap:10px; margin:0; font-size:16px; font-weight:600; color:inherit; }
      ${P} .ch-ico { width:26px; height:26px; border-radius:6px; display:grid; place-items:center; color:#fff;
        background:var(--ds-background-brand-bold, #0c66e4); flex:none; }
      ${P} .ch-ico svg { width:15px; height:15px; }
      ${P} .ch-status { margin-top:6px; min-height:18px; font-size:12px; color:var(--ds-text-subtlest, #626f86); }
      ${P} .ch-status.ok { color:var(--ds-text-success, #216e4e); }
      ${P} .ch-status.bad { color:var(--ds-text-danger, #ae2a19); }
      ${P} .ch-results { margin-top:6px; padding:4px; border:1px solid var(--ds-border, #dcdfe4); border-radius:6px;
        background:var(--ds-surface-overlay, #fff); box-shadow:var(--ds-shadow-overlay, 0 8px 12px rgba(9,30,66,.15)); }
      ${P} .ch-results[hidden] { display:none; }
      ${P} .ch-item { display:flex; align-items:center; gap:10px; padding:7px 8px; border-radius:4px; cursor:pointer; }
      ${P} .ch-item:hover, ${P} .ch-item.active { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-item.active { box-shadow:inset 3px 0 0 var(--ds-border-focused, #388bff); }
      ${P} .ch-uavatar { width:28px; height:28px; border-radius:50%; flex:none; background:var(--ds-background-neutral, #f1f2f4); }
      ${P} .ch-uname { display:flex; flex-direction:column; min-width:0; }
      ${P} .ch-uname span, ${P} .ch-uname small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      ${P} .ch-uname small { font-size:12px; color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-uname b { font-weight:700; }
      ${P} .ch-chip { margin-left:auto; flex:none; padding:1px 7px; border-radius:10px; font-size:11px;
        border:1px solid var(--ds-border, #dcdfe4); color:var(--ds-text-subtle, #44546f); white-space:nowrap; }
      ${P} .ch-more { display:block; width:100%; padding:8px; border:0; border-radius:4px; background:none; text-align:left;
        color:var(--ds-link, #0c66e4); font:inherit; cursor:pointer; }
      ${P} .ch-more:hover { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-msg { padding:8px; font-size:13px; color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-card { border:1px solid var(--ds-border, #dcdfe4); border-radius:8px; overflow:hidden;
        background:var(--ds-surface, #fff); }
      ${P} .ch-banner { height:56px; background:linear-gradient(100deg,#6a5cff 0%,#1fa8ff 30%,#27e0d4 50%,#d5e85a 80%,#f0d84a 100%); }
      ${P} .ch-avatar { width:80px; height:80px; margin:-40px auto 0; border-radius:50%; overflow:hidden;
        border:4px solid var(--ds-surface, #fff); background:#cfe8ff; }
      ${P} .ch-avatar svg, ${P} .ch-avatar img { display:block; width:100%; height:100%; object-fit:cover; }
      ${P} .ch-pname { text-align:center; font-size:17px; font-weight:600; padding:10px 14px 2px;
        color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-pname.has { color:var(--ds-text, #172b4d); }
      ${P} .ch-pmeta { text-align:center; font-size:12px; color:var(--ds-text-subtlest, #626f86); min-height:16px; }
      ${P} .ch-details { margin:10px 14px 14px; display:grid; grid-template-columns:auto 1fr; font-size:13px; }
      ${P} .ch-details:empty { display:none; }
      ${P} .ch-details dt, ${P} .ch-details dd { padding:7px 0; border-top:1px solid var(--ds-border, #dcdfe4); }
      ${P} .ch-details dt { padding-right:12px; color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-details dd { margin:0; word-break:break-word; font-weight:500; }
      ${P} .ch-details a { color:var(--ds-link, #0c66e4); }
      ${P} .ch-gt { display:flex; align-items:center; gap:12px; width:100%; padding:12px 14px; border:0; background:none;
        color:inherit; font:inherit; font-weight:600; text-align:left; cursor:pointer; }
      ${P} .ch-gt:hover { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-gt-emoji { font-size:20px; line-height:1; }
      ${P} .ch-reports { border-top:1px solid var(--ds-border, #dcdfe4); }
      ${P} .ch-reports[hidden] { display:none; }
      ${P} .ch-rep-head { display:flex; align-items:center; gap:10px; width:100%; padding:10px 14px; border:0; background:none;
        color:inherit; font:inherit; font-weight:600; text-align:left; cursor:pointer; }
      ${P} .ch-rep-head:hover { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-rep-ico { font-size:16px; line-height:1; }
      ${P} .ch-rep-chev { margin-left:auto; color:var(--ds-icon-subtle, #626f86); transition:transform .15s; }
      ${P} .ch-rep-head[aria-expanded="true"] .ch-rep-chev { transform:rotate(90deg); }
      ${P} .ch-rep-body { padding:0 14px 12px; font-size:13px; color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-rep-body[hidden] { display:none; }
      ${P} .ch-rep-count { min-width:22px; padding:1px 8px; border-radius:10px; font-size:12px; font-weight:600; text-align:center;
        background:var(--ds-background-neutral, #f1f2f4); color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-rep-count:empty { display:none; }
      ${P} .ch-gt-date { font-size:12px; color:var(--ds-text-subtlest, #626f86); white-space:nowrap; }
      @media (prefers-reduced-motion: reduce) { ${P} .ch-rep-chev { transition:none; } }
      ${P} .ch-sthead { display:flex; align-items:center; gap:12px; padding:12px 14px 8px; font-weight:600; }
      ${P} .ch-stico { font-size:20px; line-height:1; }
      ${P} .ch-stwho { margin-left:auto; padding:1px 8px; border-radius:10px; font-size:12px; font-weight:600;
        background:var(--ds-background-information, #e9f2ff); color:var(--ds-text-information, #0055cc); }
      ${P} .ch-stwho:empty { display:none; }
      ${P} .ch-stbody { display:flex; flex-direction:column; gap:8px; padding:0 14px 12px; }
      ${P} .ch-store[hidden] { display:none; }
      ${P} .ch-concepts { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:4px; }
      ${P} .ch-concepts:empty { display:none; }
      ${P} .ch-concept { display:flex; align-items:center; gap:10px; width:100%; min-height:40px; padding:6px 10px;
        border:1px solid var(--ds-border, #dcdfe4); border-radius:6px; background:var(--ds-surface, #fff);
        color:var(--ds-text, #172b4d); font:inherit; font-size:14px; text-align:left; cursor:pointer; }
      ${P} .ch-concept:hover:not(:disabled) { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-concept[aria-pressed="true"] { border-color:var(--ds-border-selected, #0c66e4);
        background:var(--ds-background-selected, #e9f2ff); box-shadow:inset 3px 0 0 var(--ds-border-selected, #0c66e4); }
      ${P} .ch-concept:disabled { cursor:default; opacity:.6; }
      ${P} .ch-concept[aria-pressed="true"]:disabled { opacity:1; }
      ${P} .ch-cicon { font-size:18px; line-height:1; flex:none; width:22px; text-align:center; }
      ${P} .ch-cname { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:500; }
      ${P} .ch-ctype { flex:none; font-size:11px; font-weight:600; padding:1px 6px; border-radius:3px;
        background:var(--ds-background-neutral, #f1f2f4); color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-concept[aria-pressed="true"] .ch-ctype { background:var(--ds-background-brand-bold, #0c66e4); color:var(--ds-text-inverse, #fff); }
      ${P} .ch-sthint { font-size:12px; color:var(--ds-text-subtlest, #626f86); }
      ${P} .ch-gt-body { padding:0 14px 12px; font-size:13px; color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-gt-count { margin-left:auto; min-width:22px; padding:1px 8px; border-radius:10px; font-size:12px; font-weight:600;
        text-align:center; background:var(--ds-background-neutral, #f1f2f4); color:var(--ds-text-subtle, #44546f); }
      ${P} .ch-gt-count:empty { display:none; }
      ${P} .ch-gt-chev { color:var(--ds-icon-subtle, #626f86); transition:transform .15s; }
      ${P} .ch-gt[aria-expanded="true"] .ch-gt-chev { transform:rotate(90deg); }
      ${P} .ch-gt-list { list-style:none; margin:0; padding:0; }
      ${P} .ch-gt-item { display:block; padding:8px 0; border-top:1px solid var(--ds-border, #dcdfe4); }
      ${P} .ch-gt-top { display:flex; align-items:center; gap:8px; }
      ${P} .ch-gt-key { font-weight:600; color:var(--ds-link, #0c66e4); text-decoration:none; white-space:nowrap; }
      ${P} .ch-gt-key:hover { text-decoration:underline; }
      ${P} .ch-gt-add { flex:none; padding:2px 10px; border:1px solid var(--ds-border, #dcdfe4); border-radius:12px;
        background:var(--ds-surface, #fff); color:var(--ds-text, #172b4d); font:600 12px/18px inherit; cursor:pointer; }
      ${P} .ch-gt-add:hover:not(:disabled) { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); }
      ${P} .ch-gt-add:focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:1px; }
      ${P} .ch-gt-add:disabled { cursor:default; opacity:.75; }
      ${P} .ch-gt-add.done { border-color:var(--ds-border-success, #4bce97); color:var(--ds-text-success, #216e4e); }
      ${P} .ch-gt-sum { margin-top:2px; color:var(--ds-text, #172b4d); overflow-wrap:anywhere; }
      ${P} .ch-lozenge { margin-left:auto; padding:1px 6px; border-radius:3px; font-size:11px; font-weight:700;
        text-transform:uppercase; white-space:nowrap; max-width:55%; overflow:hidden; text-overflow:ellipsis;
        background:var(--ds-background-neutral, #dcdfe4); color:var(--ds-text, #172b4d); }
      ${P} .ch-lozenge.indeterminate { background:var(--ds-background-information, #cce0ff); color:var(--ds-text-information, #0055cc); }
      ${P} .ch-lozenge.done { background:var(--ds-background-success, #baf3db); color:var(--ds-text-success, #216e4e); }
      ${P} .ch-gt-foot { display:flex; justify-content:space-between; gap:8px; padding-top:8px;
        border-top:1px solid var(--ds-border, #dcdfe4); font-size:12px; }
      ${P} .ch-gt-foot a, ${P} .ch-gt-foot button { color:var(--ds-link, #0c66e4); background:none; border:0; padding:0;
        font:inherit; cursor:pointer; text-decoration:none; }
      ${P} .ch-gt-foot a:hover, ${P} .ch-gt-foot button:hover { text-decoration:underline; }
      @media (prefers-reduced-motion: reduce) { ${P} .ch-gt-chev { transition:none; } }
      ${P} :focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:2px; }
    `;
    document.head.appendChild(css);
  }

  // ---------- Fitting the panel into Jira's create form ----------
  const widened = new WeakMap(); // dialog -> [{ el, props }]
  const wideCards = new Set();   // 6.12: the cards this copy has widened (one at a time)

  // Makes the dialog (and the wrappers that set its width) wider by the panel's width.
  function widen(dialog) {
    if (widened.has(dialog)) return;
    // 6.12: one widened card at a time. Blake's screenshot (2026-11-26) had the panel's 360 px added twice: the form
    // was 800 + 2 × 360 px wide and its fields started 720 + 24 px from the left, so a 360 px empty strip sat between
    // the panel and the fields. That happens when a second card in the same form is widened (its width and padding
    // then count the first card's as Jira's own) or when another copy of the Call Handler widened the card first.
    for (const c of [...wideCards]) if (c !== dialog) unwiden(c);
    const other = dialog.closest('.bk-ch-wide') || dialog.querySelector('.bk-ch-wide');
    if (other) { // left by another copy of the Call Handler (this copy's own were just undone): never widened twice
      if (!widenSkipNoted.has(other)) { widenSkipNoted.add(other); recStep('Panel width already there (another copy of the Call Handler?): not added again', { card: recEl(dialog), wide: recEl(other) }); }
      return;
    }
    const w = dialog.getBoundingClientRect().width;
    const target = Math.min(w + CONFIG.PANEL_WIDTH, window.innerWidth * 0.96);
    const changed = [];
    let el = dialog;
    for (let i = 0; i < 4 && el && el !== document.body; i++, el = el.parentElement) {
      const r = el.getBoundingClientRect().width;
      if (Math.abs(r - w) > 2) break; // stop at the first wrapper wider than the dialog
      const props = {
        width: el.style.getPropertyValue('width'),
        'max-width': el.style.getPropertyValue('max-width'),
      };
      el.style.setProperty('width', `${target}px`, 'important');
      el.style.setProperty('max-width', '96vw', 'important');
      changed.push({ el, props });
    }
    // Room for the panel on the left, keeping Jira's own left padding next to it. border-box keeps the
    // padding inside the new width, so the form stays centred instead of spilling off the screen.
    // 6.11: at least 16px, so the fields never touch the panel's edge when the card has no left padding of its own.
    const pl = Math.max(parseFloat(getComputedStyle(dialog).paddingLeft) || 0, 16);
    changed.push({ el: dialog, props: {
      'padding-left': dialog.style.getPropertyValue('padding-left'),
      'box-sizing': dialog.style.getPropertyValue('box-sizing'),
    } });
    dialog.style.setProperty('box-sizing', 'border-box', 'important');
    dialog.style.setProperty('padding-left', `${CONFIG.PANEL_WIDTH + pl}px`, 'important');
    dialog.classList.add('bk-ch-wide');
    widened.set(dialog, changed);
    wideCards.add(dialog);
    recStep('Panel fitted', { card: recEl(dialog), w: Math.round(w), target: Math.round(target), padLeft: CONFIG.PANEL_WIDTH + pl,
      position: getComputedStyle(dialog).position, caseOpen: caseOpen() });
  }
  const widenSkipNoted = new WeakSet(); // the recorder notes another copy's widened card once

  function unwiden(dialog) {
    wideCards.delete(dialog);
    const changed = widened.get(dialog);
    if (!changed) return;
    for (const { el, props } of changed) {
      for (const [k, v] of Object.entries(props)) {
        if (v) el.style.setProperty(k, v); else el.style.removeProperty(k);
      }
    }
    dialog.classList.remove('bk-ch-wide');
    widened.delete(dialog);
  }

  function buildPanel() {
    const panel = document.createElement('aside');
    panel.id = PANEL_ID;
    panel.className = 'bk-ch-ui';
    panel.setAttribute('aria-label', 'Call handler');
    panel.innerHTML = `
      <section>
        <h2><span class="ch-ico">${ICON.search}</span>Identify Employee</h2>
        <div class="ch-status" aria-live="polite">${READY_HINT}</div>
      </section>

      <section class="ch-card ch-store" aria-label="Store call" hidden>
        <div class="ch-sthead"><span class="ch-stico" aria-hidden="true">🏪</span>Store call<span class="ch-stwho"></span></div>
        <div class="ch-stbody">
          <ul class="ch-concepts" aria-label="Concepts at this site"></ul>
          <div class="ch-sthint" aria-live="polite"></div>
        </div>
      </section>

      <section class="ch-card" aria-live="polite">
        <div class="ch-banner"></div>
        <div class="ch-avatar">${ICON.avatar}</div>
        <div class="ch-pname">No account or contact selected</div>
        <div class="ch-pmeta"></div>
        <dl class="ch-details"></dl>
        <div class="ch-reports" hidden>
          <button type="button" class="ch-rep-head" aria-expanded="true" aria-controls="${ID}-reports">
            <span class="ch-rep-ico" aria-hidden="true">🗂️</span>Previous cases<span class="ch-rep-count"></span>
            <span class="ch-rep-chev" aria-hidden="true">▸</span>
          </button>
          <div class="ch-rep-body" id="${ID}-reports"></div>
        </div>
      </section>

      <section class="ch-card">
        <button type="button" class="ch-gt" aria-expanded="true" aria-controls="${ID}-gt">
          <span class="ch-gt-emoji" aria-hidden="true">🌍</span>Global Tickets
          <span class="ch-gt-count" aria-label="cases"></span><span class="ch-gt-chev" aria-hidden="true">▸</span>
        </button>
        <div class="ch-gt-body" id="${ID}-gt" aria-live="polite">
          <div class="ch-msg">Loading…</div>
        </div>
      </section>
    `;
    const $ = (s) => panel.querySelector(s);
    const p = {
      panel,
      gtBody: $('.ch-gt-body'),
      stWho: $('.ch-stwho'),
      stHint: $('.ch-sthint'),
      stSection: $('.ch-store'),
      stList: $('.ch-concepts'),
      gtCount: $('.ch-gt-count'),
      status: $('.ch-status'),
      avatar: $('.ch-avatar'),
      pname: $('.ch-pname'),
      pmeta: $('.ch-pmeta'),
      details: $('.ch-details'),
      reports: $('.ch-reports'),
      repBody: $('.ch-rep-body'),
      repCount: $('.ch-rep-count'),
    };

    // Keep Jira's shortcuts from firing while using the panel (Esc still closes the form).
    panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });

    // Previous cases drop-down under the profile (it stays open or closed as you move between callers).
    const repHead = $('.ch-rep-head');
    repHead.addEventListener('click', () => {
      const body = $('.ch-rep-body');
      body.hidden = !body.hidden;
      repHead.setAttribute('aria-expanded', String(!body.hidden));
    });

    const gt = $('.ch-gt');
    gt.addEventListener('click', () => {
      const body = $('.ch-gt-body');
      body.hidden = !body.hidden;
      gt.setAttribute('aria-expanded', String(!body.hidden));
    });
    loadGlobalTickets(p);

    return p;
  }

  // ---------- Previous cases (on the profile card) ----------
  // The most recently created cases for whoever is on the card: for a location, cases its account
  // reported or whose Facility is its concept; for a person, cases they reported.
  const jqlText = (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  let facilitySearchWorks = true; // turned off for the session if Jira won't search the Facility field

  function casesQuery(sel, concept) {
    const who = `reporter = ${jqlText(sel.user.accountId)}`;
    const field = CONFIG.PREVIOUS_CASES.facilityField;
    const key = concept && concept.raw && concept.raw.objectKey;
    if (!field || !key || !facilitySearchWorks) return { jql: who, withFacility: false };
    const aql = `Key = "${key}"`;
    return { jql: `(${who} OR ${jqlText(field)} IN aqlFunction(${jqlText(aql)}))`, withFacility: true };
  }

  async function loadPreviousCases(sel, concept, fresh = false) {
    if (!ui || state.selected !== sel) return;
    const isLocation = !!concept || !!(Store && (Store.parseStoreText(sel.user.displayName) || Store.parseStoreText(sel.user.emailAddress)));
    if (!isLocation && !CONFIG.PREVIOUS_CASES.forPeople) { ui.reports.hidden = true; return; }
    ui.reports.hidden = false;
    const body = ui.repBody;
    ui.repCount.textContent = '';
    body.innerHTML = '';
    body.appendChild(message('Loading…'));

    const max = CONFIG.PREVIOUS_CASES.max;
    let q = casesQuery(sel, concept);
    let res;
    try {
      res = await cached(`pc|${q.jql}`, () => searchCases(`${q.jql} ORDER BY created DESC`, max), fresh ? 0 : 60000);
    } catch (err) {
      if (!q.withFacility) { res = err; } else {
        // Jira wouldn't search the Facility field (another name, or not an Assets field): use the Reporter alone.
        console.warn(`[Call_Handler] Previous cases: Jira couldn’t search the "${CONFIG.PREVIOUS_CASES.facilityField}" field, so only the Reporter is used.`, err.message);
        facilitySearchWorks = false;
        q = casesQuery(sel, null);
        try { res = await cached(`pc|${q.jql}`, () => searchCases(`${q.jql} ORDER BY created DESC`, max), fresh ? 0 : 60000); }
        catch (e2) { res = e2; }
      }
    }
    if (!ui || state.selected !== sel) return;
    body.innerHTML = '';
    if (res instanceof Error) {
      body.appendChild(message(`Couldn’t load previous cases: ${res.message}.`));
    } else if (!res.issues.length) {
      body.appendChild(message(isLocation ? 'No previous cases for this location.' : 'No previous cases for this person.'));
    } else {
      ui.repCount.textContent = res.total != null ? String(res.total) : res.issues.length + (res.more ? '+' : '');
      const list = document.createElement('ul');
      list.className = 'ch-gt-list';
      for (const i of res.issues) list.appendChild(caseItem(i, true));
      body.appendChild(list);
    }
    // "View all" opens Jira's search with the same filter, every previous case, newest first.
    const foot = document.createElement('div');
    foot.className = 'ch-gt-foot';
    const all = document.createElement('a');
    all.href = `/issues/?jql=${encodeURIComponent(`${q.jql} ORDER BY created DESC`)}`;
    all.target = '_blank';
    all.rel = 'noopener';
    all.textContent = 'View all previous cases';
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.textContent = 'Refresh';
    refresh.addEventListener('click', () => loadPreviousCases(sel, concept, true));
    foot.append(all, refresh);
    body.appendChild(foot);
  }

  // ---------- Global Tickets (cases from a Jira filter) ----------
  // Jira case search, shared by Global Tickets and Previous cases. Returns { issues, more, total }.
  async function searchCases(jql, max) {
    const q = `jql=${encodeURIComponent(jql)}&fields=summary,status,created&maxResults=${max}`;
    const get = async (url) => {
      const r = await apiFetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
      if (!r.ok) { const e = new Error(`couldn’t load the cases (${r.status})`); e.status = r.status; throw e; }
      return r.json();
    };
    let d;
    try {
      d = await get(`/rest/api/3/search/jql?${q}`);
    } catch (err) {
      if (err.status !== 404 && err.status !== 410) throw err;
      d = await get(`/rest/api/2/search?${q}`); // older Jira search API
    }
    return {
      issues: (d.issues || []).map((i) => ({
        key: i.key,
        summary: (i.fields && i.fields.summary) || '',
        created: (i.fields && i.fields.created) || '',
        status: (i.fields && i.fields.status && i.fields.status.name) || '',
        cat: (i.fields && i.fields.status && i.fields.status.statusCategory && i.fields.status.statusCategory.key) || '',
      })),
      more: d.isLast === false || !!d.nextPageToken || (typeof d.total === 'number' && d.total > (d.issues || []).length),
      total: typeof d.total === 'number' ? d.total : null,
    };
  }
  const fetchGlobalTickets = () => searchCases(`filter = ${CONFIG.GLOBAL_TICKETS_FILTER}`, CONFIG.GLOBAL_TICKETS_MAX);

  // One case in a list: case number (opens in a new tab, so the create form stays open), status, subject,
  // and optionally the date it was created.
  function caseItem(i, withDate, { add = false } = {}) {
    const li = document.createElement('li');
    li.className = 'ch-gt-item';
    const top = document.createElement('div');
    top.className = 'ch-gt-top';
    const a = document.createElement('a');
    a.className = 'ch-gt-key';
    a.href = `/browse/${i.key}`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = i.key;
    top.appendChild(a);
    if (withDate && i.created) {
      const d = new Date(i.created);
      const when = document.createElement('span');
      when.className = 'ch-gt-date';
      when.textContent = d.toLocaleDateString(undefined, d.getFullYear() === new Date().getFullYear()
        ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
      when.title = `Created ${d.toLocaleString()}`;
      top.appendChild(when);
    }
    const st = document.createElement('span');
    st.className = 'ch-lozenge' + (i.cat === 'indeterminate' || i.cat === 'done' ? ' ' + i.cat : '');
    st.textContent = i.status;
    st.title = i.status;
    top.appendChild(st);
    if (add) { // Global Tickets: put this ticket in the form's Linked work items
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ch-gt-add';
      b.textContent = 'Add';
      b.title = `Link ${i.key} on this case (${CONFIG.GLOBAL_TICKETS_LINK_TYPE})`;
      b.setAttribute('aria-label', `Add ${i.key} to Linked work items`);
      b.addEventListener('click', () => addLinkedTicket(i.key, b, i.summary));
      top.appendChild(b);
    }
    const sum = document.createElement('div');
    sum.className = 'ch-gt-sum';
    sum.textContent = i.summary;
    li.append(top, sum);
    return li;
  }

  const message = (text) => {
    const m = document.createElement('div');
    m.className = 'ch-msg';
    m.textContent = text;
    return m;
  };

  async function loadGlobalTickets(p, fresh = false) {
    const body = p.gtBody;
    if (fresh || !body.querySelector('.ch-gt-list')) {
      body.innerHTML = '<div class="ch-msg">Loading…</div>';
    }
    const filterUrl = `/issues?filter=${CONFIG.GLOBAL_TICKETS_FILTER}`;
    try {
      const res = await cached(`gt|${CONFIG.GLOBAL_TICKETS_FILTER}`, fetchGlobalTickets, fresh ? 0 : 60000);
      if (!p.panel.isConnected && ui !== p) return;
      body.innerHTML = '';
      p.gtCount.textContent = res.total != null ? String(res.total) : res.issues.length + (res.more ? '+' : '');
      if (!res.issues.length) body.appendChild(message('No global tickets right now.'));
      else {
        const list = document.createElement('ul');
        list.className = 'ch-gt-list';
        for (const i of res.issues) list.appendChild(caseItem(i, false, { add: true }));
        body.appendChild(list);
      }
      const foot = document.createElement('div');
      foot.className = 'ch-gt-foot';
      const open = document.createElement('a');
      open.href = filterUrl;
      open.target = '_blank';
      open.rel = 'noopener';
      open.textContent = res.more ? 'See all in the filter' : 'Open filter';
      const refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.textContent = 'Refresh';
      refresh.addEventListener('click', () => loadGlobalTickets(p, true));
      foot.append(open, refresh);
      body.appendChild(foot);
    } catch (err) {
      body.innerHTML = '';
      const m = message(`Global Tickets: ${err.message}.`);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'ch-more';
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => loadGlobalTickets(p, true));
      body.append(m, retry);
    }
  }

  // ---------- Store call section: the site's concepts to pick from ----------
  // Hidden until a location (Store356 / Rest356 / Tireshop356) is the Reporter, whether you looked it
  // up in Reporter or it came from a store's Assets page. Then it lists every concept at that site
  // (store, restaurants, Truck Care, others); picking one sets Reporter to that concept's caller
  // account and Facility to that concept.
  const CONCEPT_ICON = { Store: '🏪', Rest: '🍔', Tireshop: '🔧', Speedco: '🚛', Other: '📍' };
  let conceptsShown = { n: null, list: [] };
  let conceptSeq = 0;
  let lastStoreView = '';
  let facilityCheckAt = 0, facilityText = '';

  async function showConcepts(n) {
    if (!ui || !Store) return;
    if (conceptsShown.n === n && conceptsShown.list.length) return;
    const mine = ++conceptSeq;
    conceptsShown = { n, list: [] };
    ui.stList.innerHTML = '';
    ui.stHint.textContent = `Looking up store ${n}…`;
    try {
      const list = await Store.concepts(n);
      if (mine !== conceptSeq || !ui) return;
      conceptsShown = { n, list };
      ui.stList.innerHTML = '';
      for (const c of list) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ch-concept';
        b.title = c.label;
        b.innerHTML = '<span class="ch-cicon" aria-hidden="true"></span><span class="ch-cname"></span><span class="ch-ctype"></span>';
        b.querySelector('.ch-cicon').textContent = CONCEPT_ICON[c.kind] || '📍';
        b.querySelector('.ch-cname').textContent = c.name;
        b.querySelector('.ch-ctype').textContent = c.kind;
        b.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the form
        b.addEventListener('click', () => {
          Store.selectConcept(n, c).then(() => { facilityCheckAt = 0; updateStoreSection(true); });
          updateStoreSection(true);
        });
        const li = document.createElement('li');
        li.appendChild(b);
        ui.stList.appendChild(li);
      }
      if (!list.length) ui.stHint.textContent = `Assets has no concepts for store ${n}.`;
      lastStoreView = '';
      updateStoreSection(true);
    } catch (err) {
      if (mine === conceptSeq && ui) ui.stHint.textContent = `Couldn’t look up store ${n}: ${err.message}`;
    }
  }

  function updateStoreSection(force = false) {
    if (!ui || !Store) return;
    const form = createDialog(); // 6.13: Reporter in any view of the form; with no form, the id only (as before)
    const v = form ? reporterValue(form) : document.querySelector(CONFIG.REPORTER.value);
    const store = Store.parseStoreText(v ? v.textContent : '');
    const busy = Store.isBusy();
    if (!store) {
      if (!ui.stSection.hidden) ui.stSection.hidden = true; // only shown while a location is the Reporter
      return;
    }
    // Which concept the form's Facility shows (read at most once a second; it's a slower lookup).
    if (force || Date.now() - facilityCheckAt > 1000) {
      facilityCheckAt = Date.now();
      try { facilityText = Store.currentFacility(); } catch (_) { facilityText = ''; }
    }
    const view = `${store ? store.type + store.n : ''}|${busy}|${facilityText}|${conceptsShown.n}|${conceptsShown.list.length}`;
    if (!force && view === lastStoreView) return; // nothing changed
    lastStoreView = view;

    ui.stSection.hidden = false;
    Store.prefetch(store.n);
    if (conceptsShown.n !== store.n) { showConcepts(store.n); return; }
    ui.stWho.textContent = `Store ${store.n}`;

    const fac = (facilityText || '').toLowerCase();
    // With Auto-fill Facility off, the concept you picked is highlighted (the Facility field is yours to set);
    // otherwise it's whichever concept the form's Facility shows.
    const picked = !facilityOn() && lastStoreFill && lastStoreFill.n === store.n && lastStoreFill.facility;
    const current = !facilityOn()
      ? (picked ? conceptsShown.list.find((c) => c.label === picked) : null) ||
        conceptsShown.list.find((c) => c.kind === store.type) // e.g. Store for Store356, until you pick one
      : conceptsShown.list.find((c) => fac.includes(c.label.toLowerCase()));
    ui.stList.querySelectorAll('.ch-concept').forEach((b, i) => {
      const c = conceptsShown.list[i];
      b.setAttribute('aria-pressed', String(!!current && c === current));
      b.disabled = busy;
    });
    if (busy) ui.stHint.textContent = 'Setting Reporter and Facility…';
    else if (conceptsShown.list.length) ui.stHint.textContent = current ? 'Pick another concept if the caller is from a different one.' : 'Pick the concept the caller is from.';
  }

  function setStatus(text, kind = '') {
    if (!ui) return;
    ui.status.textContent = text;
    ui.status.className = 'ch-status' + (kind ? ' ' + kind : '');
  }

  // A field label's own name, without the required "*", "(required)" or a "What's this?" link.
  function labelName(el) {
    return String(el.textContent || '')
      .replace(/[’‘]/g, "'")
      .replace(/\*/g, ' ')
      .replace(/\(?\brequired\b\)?/gi, ' ')
      .replace(/what's this\??/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  // ---------- People search (used by the Reporter box) ----------
  const READY_HINT = 'Search for the caller in the Reporter field. Their profile shows here.';

  // Recent searches are kept for a minute, so retyping or going back is instant.
  const searchCache = new Map();
  function cached(key, make, ms = 60000) {
    const hit = searchCache.get(key);
    if (hit && Date.now() - hit.at < ms) return hit.p;
    const p = make();
    searchCache.set(key, { at: Date.now(), p });
    p.catch(() => searchCache.delete(key));
    if (searchCache.size > 200) searchCache.delete(searchCache.keys().next().value);
    return p;
  }

  function searchUsers(term, startAt = 0, max = CONFIG.PAGE_SIZE) {
    return cached(`u|${term.toLowerCase()}|${startAt}|${max}`, () => searchUsersLive(term, startAt, max));
  }

  async function searchUsersLive(term, startAt, max) {
    const r = await apiFetch(
      `/rest/api/3/user/search?query=${encodeURIComponent(term)}&startAt=${startAt}&maxResults=${max}`,
      { credentials: 'include', headers: { Accept: 'application/json' } }
    );
    if (!r.ok) throw new Error('Search failed (' + r.status + ')');
    const raw = await r.json();
    const list = Array.isArray(raw) ? raw : [];
    const values = list.filter((u) => u.active !== false && !CONFIG.HIDE_ACCOUNT_TYPES.includes(u.accountType));
    return { values, more: list.length === max };
  }

  // Employee ID: find the People record in Assets, then the Jira account with its email.
  function usersByEmployeeId(term) {
    return cached(`id|${term}`, async () => {
      const { values } = await searchAssets(term, 0, 5, CONFIG.PEOPLE_SCHEMA, true);
      const users = await Promise.all(values.map(async ({ attrs }) => {
        try {
          const email = (attrs.find((a) => norm(a.name) === norm(CONFIG.PEOPLE_EMAIL_ATTRIBUTE)) || {}).value;
          return email ? await findJiraUser(email) : null;
        } catch (e) {
          return null;
        }
      }));
      return users.filter(Boolean);
    });
  }


  // The search behind the Reporter box: results list, keyboard, "Show more".
  // input = the text box, list = where results go, onChoose(user) runs when someone is picked.
  function makeSearch({ input, list, onChoose, onInput = () => {}, onShow = () => {}, onHide = () => {}, isActive = () => true }) {
    let timer = null, seq = 0, items = [], active = -1;
    let lastTerm = '', loaded = 0;

    const show = (on) => {
      const was = !list.hidden;
      list.hidden = !on;
      input.setAttribute('aria-expanded', String(on));
      if (on) onShow(); else if (was) onHide();
    };
    const msg = (t) => {
      list.innerHTML = '';
      const d = document.createElement('div');
      d.className = 'ch-msg';
      d.textContent = t;
      list.appendChild(d);
      items = []; active = -1; show(true);
    };
    const setActive = (i) => {
      items.forEach((it, j) => it.row.classList.toggle('active', j === i));
      active = i;
      if (items[i]) items[i].row.scrollIntoView({ block: 'nearest' });
    };

    function highlight(el, text, term) {
      const lower = text.toLowerCase(), t = term.toLowerCase();
      let i = 0;
      while (t && i < text.length) {
        const hit = lower.indexOf(t, i);
        if (hit < 0) break;
        if (hit > i) el.append(text.slice(i, hit));
        const b = document.createElement('b');
        b.textContent = text.slice(hit, hit + t.length);
        el.append(b);
        i = hit + t.length;
      }
      if (i < text.length) el.append(text.slice(i));
    }

    function makeRow(user, term, tag) {
      const row = document.createElement('div');
      row.className = 'ch-item';
      row.setAttribute('role', 'option');
      const img = document.createElement('img');
      img.className = 'ch-uavatar';
      img.alt = '';
      const av = user.avatarUrls || {};
      if (av['48x48'] || av['32x32']) img.src = av['48x48'] || av['32x32'];
      const name = document.createElement('span');
      name.className = 'ch-uname';
      const main = document.createElement('span');
      highlight(main, user.displayName || '(no name)', term);
      name.appendChild(main);
      if (user.emailAddress) {
        const small = document.createElement('small');
        highlight(small, user.emailAddress, term);
        name.appendChild(small);
      }
      row.append(img, name);
      const chipText = tag || (user.accountType === 'customer' ? 'Customer' : '');
      if (chipText) {
        const chip = document.createElement('span');
        chip.className = 'ch-chip';
        chip.textContent = chipText;
        row.appendChild(chip);
      }
      const idx = items.length;
      row.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); choose(user); });
      row.addEventListener('mouseenter', () => setActive(idx));
      items.push({ row, user });
      return row;
    }

    function render(users, more, term, append, tags = {}) {
      if (!append) {
        list.innerHTML = '';
        items = [];
        active = -1;
        if (!users.length) return msg('No matching people.');
      }
      const oldMore = list.querySelector('.ch-more');
      if (oldMore) oldMore.remove();
      const shown = new Set(items.map((it) => it.user.accountId));
      for (const u of users) {
        if (shown.has(u.accountId)) continue;
        shown.add(u.accountId);
        list.appendChild(makeRow(u, term, tags[u.accountId]));
      }
      if (more) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ch-more';
        btn.textContent = 'Show more';
        btn.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); showMore(btn); });
        list.appendChild(btn);
      }
      show(true);
    }

    async function showMore(btn) {
      const mine = seq;
      btn.disabled = true;
      btn.textContent = 'Loading…';
      try {
        const res = await searchUsers(lastTerm, loaded, CONFIG.SHOW_MORE_SIZE);
        if (mine !== seq) return;
        loaded += CONFIG.SHOW_MORE_SIZE;
        render(res.values, res.more, lastTerm, true);
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Show more (retry)';
      }
    }

    function choose(user) {
      seq++; // drop any search still on its way
      clearTimeout(timer);
      show(false);
      items = [];
      onChoose(user);
    }

    input.addEventListener('input', () => {
      if (!isActive()) return;
      clearTimeout(timer);
      onInput();
      const term = input.value.trim();
      if (term.length < CONFIG.MIN_CHARS) return show(false);
      timer = setTimeout(async () => {
        const mine = ++seq;
        msg('Searching…');
        try {
          const isId = /^\d{3,}$/.test(term);
          const [byName, byId] = await Promise.all([
            searchUsers(term),
            isId ? usersByEmployeeId(term).catch(() => []) : Promise.resolve([]),
          ]);
          if (mine !== seq) return;
          lastTerm = term;
          loaded = CONFIG.PAGE_SIZE;
          const tags = {};
          for (const u of byId) tags[u.accountId] = 'Employee ID match';
          render([...byId, ...byName.values], byName.more, term, false, tags);
        } catch (err) {
          if (mine === seq) msg(err.message);
        }
      }, CONFIG.DEBOUNCE_MS);
    });

    // While our list is open, the arrow keys, Enter and Esc belong to it (Jira's field doesn't see them).
    input.addEventListener('keydown', (e) => {
      if (!isActive()) return;
      const open = !list.hidden;
      if (open && e.key === 'ArrowDown' && items.length) setActive((active + 1) % items.length);
      else if (open && e.key === 'ArrowUp' && items.length) setActive((active - 1 + items.length) % items.length);
      else if (open && e.key === 'Enter') { const it = items[active] || items[0]; if (it) choose(it.user); }
      else if (open && e.key === 'Escape') show(false);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    input.addEventListener('blur', () => setTimeout(() => show(false), 150));
    input.addEventListener('focus', () => { if (isActive() && items.length && input.value) show(true); });

    return { hide: () => show(false) };
  }

  // ---------- Reporter: one search (the call handler's), then Jira's field is set once ----------
  // Clicking (or tabbing into) Jira's Reporter opens the call handler's search box right on top of it.
  // Jira doesn't search while you type, so there's only one search per keystroke. Picking someone
  // looks up the account and then sets Jira's real Reporter field once, by email. Store calls use the
  // same path (setReporterAccount).
  const hookedReporters = new WeakMap(); // Jira's Reporter input -> the form element it was hooked in (6.13)
  // 6.13: Jira's Reporter input, looked up fresh every time it's needed. Full screen and the smaller view draw Reporter
  // separately and needn't give its input the same id (in the smaller view Team's input is react-select-team-input
  // while its label points at customfield_10001-field), so #reporter-field alone could miss it in one view: Reporter
  // was then never hooked there and Jira's own list opened. Tried in order: CONFIG.REPORTER.input (ids,
  // aria-labelledby), then the "Reporter" label (its id in aria-labelledby, its `for`, or the picker input inside the
  // label's own field). Never the call handler's own box or panel.
  const REP_PICKER_INPUT = '.fabric-user-picker__input, input[role="combobox"]';
  const notRepUi = (x) => !!x && x.id !== 'bk-ch-rep-input' && !x.closest('#bk-ch-panel, .bk-ch-ui');
  function reporterInput(root) {
    if (!root || !root.querySelectorAll) return null;
    // A Reporter that's showing first (the other view's copy may linger hidden while Jira draws the new one: ship-check).
    const hits = [...root.querySelectorAll(CONFIG.REPORTER.input)].filter(notRepUi);
    const hit = hits.find((x) => x.getClientRects().length > 0) || hits[0];
    if (hit) return hit;
    const label = [...root.querySelectorAll('label')].find((l) => notRepUi(l) &&
      /^reporter(?: required)?$/.test(l.textContent.replace(/\*/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()));
    if (!label) return null;
    const byAria = label.id && root.querySelector(`input[aria-labelledby~="${CSS.escape(label.id)}"]`);
    if (notRepUi(byAria)) return byAria;
    const byFor = label.htmlFor && document.getElementById(label.htmlFor);
    if (byFor && byFor.matches('input') && notRepUi(byFor) && root.contains(byFor)) return byFor;
    // The picker input in the label's own field: up to 6 wrappers up, never one that holds another field's label.
    for (let w = label.parentElement, i = 0; w && w !== root && i < 6; w = w.parentElement, i++) {
      if ([...w.querySelectorAll('label')].some((l) => l !== label)) break;
      const x = [...w.querySelectorAll(REP_PICKER_INPUT)].find(notRepUi);
      if (x) return x;
    }
    return null;
  }
  // 6.13: the element showing Reporter's value: inside the Reporter control found above, else by its id anywhere in
  // the form (as before 6.13), so a moment without the value inside the control never reads as "Reporter cleared".
  function reporterValue(root) {
    if (!root || !root.querySelector) return null;
    const input = reporterInput(root);
    const c = input && input.closest(CONFIG.REPORTER.control);
    return (c && c.querySelector(`${CONFIG.REPORTER.value}, .fabric-user-picker__single-value`)) || root.querySelector(CONFIG.REPORTER.value);
  }
  let reporterFilling = false; // true while the script itself is setting Jira's Reporter
  let storeFilling = false;    // true while a store call is filling Reporter and Facility
  const SEARCH_ICON_URL = 'url("data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 24 24"><path fill="#8590a2" fill-rule="evenodd" d="M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M1 7a6 6 0 1 1 10.74 3.68l3.29 3.29-1.06 1.06-3.29-3.29A6 6 0 0 1 1 7" clip-rule="evenodd"/></svg>') + '")';

  // 6.9: one set of controls per search box (place / close / follow / reclaim), shared by every hook of that box. Jira
  // draws Reporter again when the form's layout changes (full screen, smaller, minimized and back), and each new
  // Reporter is hooked again. Before 6.9 the box kept the first hook's controls (its list placed for the old field)
  // and every redraw left one more scroll listener behind.
  const repBoxes = new WeakMap(); // box -> shared controls
  let lastRepShared = null;       // the newest box's controls (6.11)
  let lastPointerAt = 0; // your last click anywhere (tells "you clicked elsewhere" from "the page took the cursor")
  document.addEventListener('pointerdown', (e) => { if (e.isTrusted) lastPointerAt = Date.now(); }, true);
  // An open search box follows Reporter when the form's layout changes while it's open (6.9).
  function followReporterBox(dialog) {
    const b = dialog && dialog.querySelector('#bk-ch-rep-input');
    const s = b && repBoxes.get(b);
    if (s && s.follow) s.follow();
  }
  // The part of the screen an absolutely placed element can be seen in: the window, cut down by every wrapper above
  // its containing block that clips what overflows it (6.9).
  function visibleBox(el) {
    let top = 0, bottom = window.innerHeight;
    for (let p = el.offsetParent; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue;
      const r = p.getBoundingClientRect();
      top = Math.max(top, r.top);
      bottom = Math.min(bottom, r.bottom);
    }
    return { top, bottom };
  }

  function hookReporter(dialog) {
    followReporterBox(dialog);
    const input = reporterInput(dialog); // 6.13: found fresh, in whichever view the form is in
    if (!input) return;
    // 6.13: hooked once per form element. When the element it was hooked in is gone or no longer holds it (Jira moved
    // the field into another form element), it's hooked again here and the older hook's listeners stand down.
    const prev = hookedReporters.get(input);
    if (prev && prev.isConnected && prev.contains(input)) return;
    hookedReporters.set(input, dialog);
    const current = () => hookedReporters.get(input) === dialog;
    recStep('Reporter: hooked', { input: recEl(input), again: !!prev }); // 6.13: which Reporter box this view has
    const control = input.closest(CONFIG.REPORTER.control) || input;

    // Our search box and results list (one of each per form).
    let box = dialog.querySelector('#bk-ch-rep-input');
    let list = dialog.querySelector('#bk-ch-rep-list');
    const fresh = !box || !repBoxes.has(box);
    if (fresh) {
      if (box) box.remove();
      if (list) list.remove();
      box = document.createElement('input');
      box.id = 'bk-ch-rep-input';
      box.type = 'search';
      box.name = `ch-reporter-${Date.now()}`;
      Object.assign(box, { autocomplete: 'off', hidden: true, placeholder: 'Search by name, email or employee ID' });
      box.setAttribute('role', 'combobox');
      box.setAttribute('aria-label', 'Search for the Reporter');
      box.setAttribute('aria-controls', 'bk-ch-rep-list');
      box.setAttribute('aria-autocomplete', 'list');
      box.setAttribute('data-lpignore', 'true');
      box.setAttribute('data-1p-ignore', 'true');
      // 6.9: Jira's form keeps the keyboard to itself (its focus lock); this lets you type in our box in every
      // layout of the form (the same attribute KAPreview uses for its window).
      box.setAttribute('data-no-focus-lock', '');
      box.style.backgroundImage = SEARCH_ICON_URL;
      list = document.createElement('div');
      list.id = 'bk-ch-rep-list';
      list.className = 'bk-ch-ui ch-results';
      list.setAttribute('role', 'listbox');
      list.setAttribute('data-no-focus-lock', '');
      list.hidden = true;
      dialog.append(box, list);
      // 6.11: an older box Jira threw away while it was open lets go of its scroll / resize listeners now (ship-check).
      if (lastRepShared && lastRepShared.close) lastRepShared.close();
      const shared = { openedAt: 0, reclaims: 0 };
      lastRepShared = shared;
      shared.onScroll = (e) => {
        if (box.hidden || !shared.place) return;
        if (!box.isConnected) { shared.close(); return; } // Jira threw the form away while the box was open
        if (e && e.target instanceof Node && list.contains(e.target)) return; // the results list scrolling itself
        shared.place();
      };
      repBoxes.set(box, shared);
    }
    const shared = repBoxes.get(box);
    const ctl = () => (reporterInput(dialog) || input).closest(CONFIG.REPORTER.control) || control;

    // Where the box's own top-left (0, 0) is on screen. The box and list are positioned against whichever element
    // holds them (the nearest positioned one, with its scroll), which is the dialog only in some of Jira's layouts:
    // out of full screen or minimized it can be another wrapper, so measuring against the dialog put the box
    // somewhere else while the click on Reporter was still taken (6.8). Measured on whichever of the two is showing.
    // 6.9: also how much a wrapper scales it (sx, sy: 1 when nothing is scaled), so the offsets are scaled back.
    const origin = () => {
      const scale = (onScreen, css) => (css && Math.abs(onScreen / css - 1) > 0.02 ? onScreen / css : 1);
      for (const x of [box, list]) {
        if (x.hidden) continue;
        x.style.top = '0px'; x.style.left = '0px';
        const r = x.getBoundingClientRect();
        if (r.width || r.height) return { top: r.top, left: r.left, sx: scale(r.width, x.offsetWidth), sy: scale(r.height, x.offsetHeight) };
      }
      const dr = dialog.getBoundingClientRect(); // neither is showing: the dialog, as before
      return { top: dr.top, left: dr.left, sx: 1, sy: 1 };
    };
    // Puts the box over Jira's Reporter (and the list under it). True when the box really sits on Reporter.
    const place = () => {
      const c = ctl();
      if (!c.isConnected) return false;
      const cr = c.getBoundingClientRect();
      if (!cr.width || !cr.height) return false; // Reporter isn't showing (e.g. the form is minimized)
      const o = origin();
      Object.assign(box.style, {
        top: `${(cr.top - o.top) / o.sy}px`, left: `${(cr.left - o.left) / o.sx}px`,
        width: `${cr.width / o.sx}px`, height: `${cr.height / o.sy}px`,
      });
      list.style.top = `${(cr.bottom - o.top + 4) / o.sy}px`;
      const lw = Math.max(cr.width / o.sx, 320);
      // 6.11: a narrow Reporter near the window's right edge: the (wider) list moves left so it stays on screen.
      const shift = Math.max(0, Math.min(cr.left + lw * o.sx - (window.innerWidth - 8), cr.left - 8));
      list.style.left = `${(cr.left - o.left - shift) / o.sx}px`;
      list.style.width = `${lw}px`;
      if (!list.hidden) {
        // 6.9: no room for the results under Reporter (a smaller form or window cuts them off): they open above it,
        // when there's more room there.
        const room = visibleBox(list), lr = list.getBoundingClientRect();
        if (lr.bottom > room.bottom && cr.top - room.top > room.bottom - cr.bottom) {
          list.style.top = `${(cr.top - o.top - 4 - lr.height) / o.sy}px`;
        }
      }
      shared.lastRect = `${Math.round(cr.top)}|${Math.round(cr.left)}|${Math.round(cr.width)}`;
      if (box.hidden) return true;
      const br = box.getBoundingClientRect();
      return Math.abs(br.top - cr.top) < 3 && Math.abs(br.left - cr.left) < 3;
    };
    const ready = () => isEnabled() && !!ui && !reporterFilling && !storeFilling;

    // 6.11: the box can't sit on Reporter inside its holder (a wrapper that moves or scales it in the smaller view):
    // it's pinned to the screen instead (position:fixed, placed the same way), so the call handler's own search still opens.
    function pinFixed() {
      if (box.style.position === 'fixed') return false;
      box.style.position = 'fixed';
      list.style.position = 'fixed';
      return true;
    }
    // 6.11: the box and list move right next to Jira's own Reporter box (beside its control, not inside it), so
    // whatever lets Jira's Reporter have the cursor lets our box have it too, in every view of the form. Pinned to
    // the screen there, so a wrapper that clips Jira's field can't cut the list off. False when they're already there.
    function moveBesideReporter() {
      const home = ctl().parentElement;
      if (!home || !home.isConnected || !dialog.contains(home) || box.parentElement === home) return false;
      home.append(box, list);
      shared.moved = true;
      pinFixed();
      return true;
    }
    // Pinned only when Reporter is really showing (not a blip of a layout change: ship-check), and only for this opening.
    const ctlShows = () => { const c = ctl(); const r = c.isConnected && c.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0; };
    const placeAnyway = () => place() || (ctlShows() && pinFixed() && place());

    // Opens our box over Reporter. False (and nothing opened) only when the browser won't show it or give it the cursor
    // at all; then Jira's own field is used, as the very last resort.
    function openSearch() {
      if (!ready()) return false;
      const wasOpen = !box.hidden;
      if (!wasOpen) {
        box.value = ''; // 6.11: opened again while open (the cursor came back through Jira's Reporter): text kept
        // A box pinned on an earlier opening goes back to its normal placement (it stays pinned only beside Reporter).
        if (!shared.moved) box.style.position = list.style.position = '';
      }
      box.hidden = false; // showing first, so its position can be measured
      if (!placeAnyway()) {
        box.hidden = true;
        recStep('Reporter: the search box couldn’t be placed over Reporter; Jira’s own field is used', { box: recEl(ctl()) });
        return false;
      }
      document.addEventListener('scroll', shared.onScroll, true);
      window.addEventListener('resize', shared.onScroll);
      if (!wasOpen) { shared.openedAt = Date.now(); shared.reclaims = 0; }
      box.focus();
      // The page wouldn't let the box have the cursor where it is: beside Jira's own Reporter it can (6.11).
      if (document.activeElement !== box && moveBesideReporter() && placeAnyway()) box.focus();
      if (document.activeElement !== box) {
        closeSearch();
        recStep('Reporter: the search box couldn’t take the cursor; Jira’s own field is used', { focus: recEl(document.activeElement) });
        return false;
      }
      if (!wasOpen) recStep('Reporter: search box opened', { holder: recEl(box.offsetParent), fixed: box.style.position === 'fixed' });
      return true;
    }
    function closeSearch() {
      box.hidden = true;
      list.hidden = true;
      document.removeEventListener('scroll', shared.onScroll, true);
      window.removeEventListener('resize', shared.onScroll);
    }
    // Jira took the cursor straight back out of the box it just opened (its form keeps the cursor on its Minimize
    // button, and the smaller view moves it after your click). 6.9 gave the click to Jira's own Reporter list for the
    // rest of the form, so the call handler's search (employee ID, Assets, the account) wasn't used and the account
    // wasn't found. 6.11: the cursor is put back in our box (from the second time on, with the box moved beside Jira's
    // Reporter), up to 3 times per opening. True when it was put back; false = it kept being taken, and the box closes
    // as usual (click Reporter again).
    function reclaim(to) {
      if (shared.reclaims >= 3) {
        recStep('Reporter: Jira kept taking the cursor out of the search box; it closes (click Reporter again)', { to: recEl(to) });
        return false;
      }
      shared.reclaims++;
      // A one-off pull (the smaller view moving the cursor after your click) just needs the cursor back; a second one
      // means our box sits where Jira won't let the cursor stay.
      const moved = shared.reclaims >= 2 && moveBesideReporter();
      recStep('Reporter: Jira took the cursor out of the search box; it was put back', { to: recEl(to), n: shared.reclaims, movedBesideReporter: moved });
      setTimeout(() => {
        if (box.hidden || !box.isConnected) return;
        if (moved && !placeAnyway()) { shared.close(); return; }
        try { box.focus({ preventScroll: true }); } catch (_) { /* fine */ }
        if (document.activeElement !== box) shared.close();
      }, 0);
      return true;
    }
    // While the box is open, it stays on Reporter if the form's layout moves Reporter (6.9).
    function follow() {
      if (box.hidden) return;
      const c = ctl();
      const r = c && c.isConnected ? c.getBoundingClientRect() : null;
      if (!r || !r.width || !r.height) return; // Reporter isn't showing for a moment (minimized closes the box)
      const br = box.getBoundingClientRect();
      if (shared.lastRect === `${Math.round(r.top)}|${Math.round(r.left)}|${Math.round(r.width)}`) return; // Reporter hasn't moved
      if (Math.abs(br.top - r.top) >= 3 || Math.abs(br.left - r.left) >= 3 || Math.abs(br.width - r.width) >= 3) place();
    }
    // The newest Reporter's controls are the ones the box uses (6.9).
    Object.assign(shared, { place, close: closeSearch, follow, reclaim });

    // Clicking Jira's Reporter opens our box instead of Jira's list (its clear ⊗ still works). The click is only
    // kept from Jira when our box did open over Reporter (6.8); otherwise Jira's own list opens as usual.
    control.addEventListener('mousedown', (e) => {
      if (!current() || !ready() || e.target.closest('button, [aria-label="clear"]')) return;
      if (!openSearch()) return;
      e.preventDefault();
      e.stopPropagation(); // Jira never sees the click, so its own search doesn't open
    }, true);
    // Tabbing into Jira's Reporter moves you into our box.
    input.addEventListener('focus', () => { if (current() && ready()) openSearch(); });

    if (!fresh) return; // box and list already wired up for this form
    makeSearch({
      input: box,
      list,
      isActive: () => isEnabled() && !!ui,
      onShow: () => shared.place(),
      onChoose: (user) => {
        shared.close();
        selectUser(user); // fills the profile and sets Jira's Reporter once
      },
    });
    box.addEventListener('keydown', (e) => {
      // Esc with no results open closes the box (without closing the whole form).
      if (e.key === 'Escape' && list.hidden) { e.preventDefault(); e.stopPropagation(); shared.close(); }
      if (e.key === 'Tab') shared.close();
      if (e.key !== 'Escape') e.stopPropagation(); // keep Jira's shortcuts out of it
    });
    box.addEventListener('blur', (e) => {
      // The cursor left the box right after it opened, with no new click of yours (the click that opened it came
      // before openedAt) and this window still in use: Jira's form pulled it away (to its Minimize button, in Blake's
      // logs). 6.11: it's put back in our box (reclaim), never handed to Jira's own Reporter list.
      const toOurs = e.relatedTarget && list.contains(e.relatedTarget);
      const rt = e.relatedTarget;
      const toButtonOrNowhere = !rt || rt === document.body || (rt.matches && rt.matches('button, [role="button"]'));
      const defaultsRunning = defaults.session === formSession && !defaults.finished;
      if (!box.hidden && !toOurs && toButtonOrNowhere && !defaultsRunning && !reporterFilling && !storeFilling &&
          Date.now() - shared.openedAt < 1500 && lastPointerAt <= shared.openedAt && document.hasFocus() && shared.reclaim(rt)) return;
      setTimeout(() => { if (document.activeElement !== box) shared.close(); }, 160);
    });
  }

  // Sets Jira's real Reporter field to this account (the only place the script does this).
  // Returns '' when done, or the reason it couldn't.
  async function setReporterAccount(user) {
    const dialog = createDialog();
    if (!dialog) return 'the create form isn’t open';
    reporterFilling = true;
    const unlock = lockFields('reporter'); // 6.10: your clicks and keys in the form wait until Reporter is set
    try {
      return await fillReporter(dialog, user, accountEmail(user));
    } finally {
      unlock();
      reporterFilling = false;
      const d = createDialog() || dialog;
      const v = reporterValue(d);
      lastReporter.set(d, v ? v.textContent.trim() : '');
    }
  }

  // ---------- Profile follows Reporter when it's picked from Jira's own list ----------
  const lastReporter = new WeakMap(); // dialog -> Reporter text last seen
  let lastJiraOptionText = '';

  // Remember the text of the Jira option picked (it often includes the email).
  document.addEventListener('mousedown', (e) => {
    const opt = e.target.closest && e.target.closest(CONFIG.REPORTER.option);
    if (opt) lastJiraOptionText = opt.textContent || '';
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches) return;
    if (!e.target.matches(CONFIG.REPORTER.input) && e.target !== reporterInput(createDialog())) return; // 6.13: any view
    const id = e.target.getAttribute('aria-activedescendant');
    const opt = id && document.getElementById(id);
    if (opt) lastJiraOptionText = opt.textContent || '';
  }, true);

  function watchReporter(dialog) {
    const v = reporterValue(dialog);
    const text = v ? v.textContent.trim() : '';
    if (!lastReporter.has(dialog)) { lastReporter.set(dialog, text); return; } // the form's starting value
    if (text === lastReporter.get(dialog)) return;
    lastReporter.set(dialog, text);
    if (reporterFilling) return;
    if (!text) { if (state.selected) clearSelection(); return; } // Reporter cleared with its ⊗
    if (state.selected && state.selected.label === text) return; // already showing this person
    showReporterProfile(text, lastJiraOptionText);
  }

  async function showReporterProfile(name, optionText) {
    setStatus(`Looking up ${name}…`);
    try {
      const email = (optionText.match(/[^\s<>()]+@[^\s<>()]+\.[a-z]{2,}/i) || [])[0] || '';
      const { values } = await searchUsers(email || name, 0, 20);
      const byEmail = email && values.find((u) => (u.emailAddress || '').toLowerCase() === email.toLowerCase());
      const byName = values.filter((u) => (u.displayName || '').trim() === name);
      const user = byEmail || (byName.length === 1 ? byName[0] : null);
      if (!user) {
        setStatus(byName.length > 1
          ? `Reporter is ${name}, but more than one account has that name, so the profile isn’t shown.`
          : `Reporter is ${name}, but their account couldn’t be found.`, 'bad');
        return;
      }
      await selectUser(user, { setReporter: false });
    } catch (err) {
      setStatus(`Couldn’t look up ${name}: ${err.message}`, 'bad');
    }
  }

  // ---------- Profile card + Reporter ----------
  const norm = (x) => String(x || '').toLowerCase().replace(/[\s_-]+/g, '');

  // Shows the chosen Jira account in the panel, loads their People details, then sets Reporter.
  async function selectUser(user, { setReporter = true } = {}) {
    if (!ui) return;
    const sel = { user, label: user.displayName };
    state.selected = sel;
    state.attrs = [];
    // Set Reporter right away (Jira's list is usually still open with this person in it);
    // the profile card loads alongside.
    const reporterDone = setReporter ? applyReporter(sel) : null;

    const av = user.avatarUrls || {};
    ui.avatar.innerHTML = '';
    if (av['48x48']) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = av['48x48'];
      img.onerror = () => { ui.avatar.innerHTML = ICON.avatar; };
      ui.avatar.appendChild(img);
    } else {
      ui.avatar.innerHTML = ICON.avatar;
    }
    ui.pname.textContent = user.displayName || '(no name)';
    ui.pname.classList.add('has');
    ui.reports.hidden = false;
    ui.pmeta.textContent = user.accountType === 'customer' ? 'Customer account' : '';
    ui.details.innerHTML = '<dt>Loading details…</dt><dd></dd>';

    const addRow = (label, value) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      if (value instanceof Node) dd.appendChild(value);
      else dd.textContent = value;
      ui.details.append(dt, dd);
    };

    // A location (Store356 / Rest356 / Tireshop356): its own short card, no People lookup needed.
    const store = Store && (Store.parseStoreText(user.displayName) || Store.parseStoreText(user.emailAddress));
    if (store) {
      await renderStoreCard(sel, store);
      if (reporterDone) await reporterDone;
      else setStatus('');
      return;
    }

    try {
      let obj = null, attrs = null;
      const { found } = await getSchemas();
      const people = found.find((x) => norm(x.want) === norm(CONFIG.PEOPLE_SCHEMA));
      const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const record = await cached(`p|${user.accountId}`, async () => {
        if (people && user.emailAddress) {
          const { values: hits } = await runAql(
            `objectSchemaId = ${people.id} AND "${CONFIG.PEOPLE_EMAIL_ATTRIBUTE}" = "${esc(user.emailAddress)}"`,
            { max: 1, withAttrs: true });
          if (hits[0]) return hits[0];
        }
        if (people && user.displayName) {
          const nameAttr = (CONFIG.PEOPLE_FIELDS[0] || {}).attr || 'DisplayName';
          const { values: hits } = await runAql(
            `objectSchemaId = ${people.id} AND "${nameAttr}" = "${esc(user.displayName)}"`, { max: 2, withAttrs: true })
            .catch(() => ({ values: [] }));
          if (hits.length === 1) return hits[0]; // only trust a name match if it's unique
        }
        return null;
      }, 5 * 60000);
      if (record) ({ obj, attrs } = record);
      if (state.selected !== sel) return;
      ui.details.innerHTML = '';
      if (!obj) {
        addRow('Email Address', user.emailAddress || 'Hidden in Jira');
        addRow('Assets', 'No matching People record');
      } else {
        state.attrs = attrs;
        for (const f of CONFIG.PEOPLE_FIELDS) {
          const hit = attrs.find((a) => norm(a.name) === norm(f.attr));
          addRow(f.label, hit ? hit.value : 'Not listed');
        }
      }
    } catch (err) {
      if (state.selected !== sel) return;
      ui.details.innerHTML = '';
      addRow('Email Address', user.emailAddress || 'Hidden in Jira');
      addRow('Assets', err.message);
    }
    loadPreviousCases(sel, null); // a person's previous cases (runs alongside)

    if (reporterDone) await reporterDone;
    else setStatus('');
  }

  // ---------- Locations (Store356 / Rest356 / Tireshop356): their short profile card ----------
  let lastStoreFill = null; // { type, n, facility } from the latest store fill

  // Reads one card field (District, State, ...) for a concept, from its Facility record and, if needed,
  // the records it links to. See CONFIG.STORE_CARD_FIELDS for the order it looks in.
  const details = (id) => cached(`det|${id}`, () => getObjectDetails(id), 5 * 60000).catch(() => ({ attrs: [], links: [] }));
  const loggedFacilities = new Set();

  async function siteValue(concept, f) {
    const exact = (attrs) => (f.attrs || []).map((w) => attrs.find((a) => norm(a.name) === norm(w))).find(Boolean);
    const like = (attrs) => {
      if (!f.match) return null;
      const re = new RegExp(f.match, 'i');
      return attrs.find((a) => re.test(a.name) && !/status/i.test(a.name)); // "State", never "Status"
    };
    const fromAddress = (attrs) => {
      if (!f.fromAddress) return null;
      for (const a of attrs) {
        const m = /,\s*([A-Z]{2})\s+\d{5}(?:-\d{4})?\b/.exec(a.value) || /\b([A-Z]{2})\s+\d{5}(?:-\d{4})?\s*$/.exec(a.value);
        if (m) return { name: a.name, value: m[1] };
      }
      return null;
    };

    const own = await details(concept.id);
    if (CONFIG.DEBUG && !loggedFacilities.has(concept.id)) { // troubleshooting only
      loggedFacilities.add(concept.id);
      console.info(`[Call_Handler] ${concept.label}: attributes in Assets:`, own.attrs.map((a) => `${a.name} = ${a.value}`).join(' | ') || '(none)',
        own.links.length ? `| links to: ${own.links.map((l) => `${l.via} (#${l.id})`).join(', ')}` : '');
    }
    let hit = exact(own.attrs) || like(own.attrs);
    if (hit) return hit.value;

    // Not on the Facility itself: look on the records it links to (its Site, Address, ...).
    const linked = await Promise.all(own.links.slice(0, 6).map((l) => details(l.id)));
    for (const d of linked) { hit = exact(d.attrs) || like(d.attrs); if (hit) return hit.value; }

    // Last resort for State: an address with "…, OK 73111" in it.
    hit = fromAddress(own.attrs) || linked.map((d) => fromAddress(d.attrs)).find(Boolean);
    return hit ? hit.value : '';
  }

  // The short card for a location: Display Name, Location, District, State (CONFIG.STORE_CARD_FIELDS).
  async function renderStoreCard(sel, store) {
    if (!ui) return;
    const user = sel.user;
    const write = (vals) => {
      if (state.selected !== sel || !ui) return;
      ui.details.innerHTML = '';
      for (const f of CONFIG.STORE_CARD_FIELDS) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = f.label;
        dd.textContent = vals[f.label] || '';
        ui.details.append(dt, dd);
      }
    };
    const vals = {};
    for (const f of CONFIG.STORE_CARD_FIELDS) vals[f.label] = f.source === 'name' ? (user.displayName || '') : 'Loading…';
    write(vals);
    try {
      // The concept: the one just filled, else whatever the form's Facility shows, else the default.
      const list = await Store.concepts(store.n);
      const fac = (lastStoreFill && lastStoreFill.n === store.n && lastStoreFill.facility) || Store.currentFacility() || '';
      let c = list.find((x) => x.label === fac || fac.toLowerCase().includes(x.label.toLowerCase()));
      if (!c) c = await Store.defaultConcept(store.type, store.n);
      if (!sel.concept || sel.concept.id !== (c && c.id)) {
        sel.concept = c;
        loadPreviousCases(sel, c); // this location's previous cases (runs alongside)
      }
      for (const f of CONFIG.STORE_CARD_FIELDS) {
        if (f.source === 'location') vals[f.label] = c ? c.label : 'Not listed';
        else if (f.attrs || f.match) vals[f.label] = c ? await siteValue(c, f) || 'Not listed' : 'Not listed';
      }
    } catch (err) {
      log('store card', err);
      for (const f of CONFIG.STORE_CARD_FIELDS) if (vals[f.label] === 'Loading…') vals[f.label] = 'Not listed';
    }
    write(vals);
  }

  // A store fill finished: the profile's location and the concept list follow it.
  function onStoreFilled(info) {
    lastStoreFill = info;
    facilityCheckAt = 0;
    updateStoreSection(true);
    const sel = state.selected;
    const store = sel && Store && (Store.parseStoreText(sel.user.displayName) || Store.parseStoreText(sel.user.emailAddress));
    if (store && store.n === info.n) renderStoreCard(sel, store);
  }

  // Sets Jira's Reporter field to the picked person, by their email address.
  async function applyReporter(sel) {
    const dialog = createDialog();
    if (!dialog) return setStatus('The create form isn’t open.', 'bad');
    const email = accountEmail(sel.user);
    setStatus(`Setting Reporter to ${email || sel.user.displayName}…`);
    try {
      const why = await setReporterAccount(sel.user);
      if (state.selected !== sel) return;
      if (why) setStatus(`Reporter not set: ${why}.`, 'bad');
      else setStatus(''); // success: no message needed, Reporter shows the person
    } catch (err) {
      if (state.selected === sel) setStatus(`Reporter not set: ${err.message}.`, 'bad');
    }
  }

  function clearSelection() {
    state.selected = null;
    state.attrs = [];
    if (!ui) return;
    ui.avatar.innerHTML = ICON.avatar;
    ui.pname.textContent = 'No account or contact selected';
    ui.pname.classList.remove('has');
    ui.reports.hidden = true;
    ui.pmeta.textContent = '';
    ui.details.innerHTML = '';
    setStatus(READY_HINT);
  }

  // ---------- Jira form helpers ----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Polls fn until it returns something (or the time runs out). An error in fn counts as "not yet".
  async function waitFor(fn, ms = 10000, every = 200) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try {
        const v = fn();
        if (v) return v;
      } catch (_) { /* not yet */ }
      await sleep(every);
    }
    return null;
  }

  function setNativeValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // ---------- Quick fill (test; "Quick fill (test)" in Settings → General, off at first) ----------
  // Fills Jira's pickers (Reporter, Team, Space, Work type) in one go, without moving your cursor: the whole text
  // is set and Jira is told it changed, the way a paste does, and the last key is "pressed" on the box itself for
  // boxes that only search on a key press. No cursor moves, so you can keep typing elsewhere, and the pauses the
  // typing needs are skipped. A box that doesn't respond (its list doesn't open) is typed into as before, and is
  // typed into for the rest of this session. (Facility isn't included: Jira puts the cursor in its search itself.)
  const quickSkip = new Set();
  const quickName = (input) => (input.id || '').replace(/\d+/g, '#') || input.getAttribute('aria-label') || 'box';
  function quickPaste(input, text) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    if (input.value) {
      set.call(input, '');
      input.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
    }
    input.dispatchEvent(new InputEvent('beforeinput', { data: text, inputType: 'insertFromPaste', bubbles: true, cancelable: true }));
    set.call(input, text);
    input.dispatchEvent(new InputEvent('input', { data: text, inputType: 'insertFromPaste', bubbles: true }));
    const k = text.slice(-1);
    const code = /\d/.test(k) ? `Digit${k}` : /[a-z]/i.test(k) ? `Key${k.toUpperCase()}` : '';
    for (const type of ['keydown', 'keyup']) input.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true, cancelable: true }));
  }
  // The box responded: its list is open (Jira marks the box aria-expanded) or its options are showing.
  const responded = (input) => {
    if (input.getAttribute('aria-expanded') === 'true') return true;
    const base = (input.id || '').replace(/-input$/, '');
    return !!(base && document.querySelector(`[id^="${base}-option"]`));
  };
  // true: the box took the text. false: quick fill is off, or the box didn't respond (type into it instead).
  async function quickFill(input, text) {
    if (!quickOn() || !input || quickSkip.has(quickName(input))) return false;
    quickPaste(input, text);
    if (await waitFor(() => responded(input), 800, 30)) return true;
    quickSkip.add(quickName(input));
    log(`Quick fill: ${quickName(input)} didn't respond, so it's typed into instead (for the rest of this session)`);
    return false;
  }

  // Messages shown on the Jira page itself (the call handler is closed by then).
  // kind: true / 'ok' (green), 'warn' (orange), false / 'error' (red).
  function pageToast(text, kind = true, ms = 9000) {
    const bg = kind === 'warn' ? '#b65c02' : (kind === false || kind === 'error') ? '#a8321e' : '#1f6f50';
    const el = document.createElement('div');
    el.textContent = text;
    Object.assign(el.style, {
      position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: 2147483647,
      maxWidth: '520px', whiteSpace: 'pre-wrap', padding: '12px 16px', borderRadius: '8px',
      background: bg, color: '#fff', boxShadow: '0 8px 20px rgba(0,0,0,.4)',
      font: '14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  // Finds the person's Jira account by email.
  async function findJiraUser(email) {
    const { values: users } = await searchUsers(email, 0, 10);
    // Exact email match first; a single result is accepted when Jira hides emails. Never guess among several.
    return users.find((u) => (u.emailAddress || '').toLowerCase() === email.toLowerCase()) ||
      (users.length === 1 ? users[0] : null);
  }

  // The visible create dialog (the one with a Summary field).
  // While the form stays open it's remembered (a quick "still there?" check), so the page is searched
  // for it at most once a second, or when it closes. With no form open, the search runs at most every 25 ms.
  let dialogMemo = { at: 0, d: null };
  const SUMMARY = 'input[name="summary"], #summary-field';
  // A case being viewed (its page, or a case in a panel or pop-up). Its summary can be edited in place, so a
  // Summary box alone doesn't make something the create form.
  const CASE_VIEW = '[data-testid^="issue.views.issue-base"], [data-testid="issue.views.issue-details.issue-layout"], #jira-issue-header';
  const CASE_URL = /\/browse\/[A-Z][A-Z0-9_]+-\d+|\/(?:issues|queues)\/(?:[^?#]*\/)?[A-Z][A-Z0-9_]+-\d+(?:[/?#]|$)|[?&]selectedIssue=[A-Z][A-Z0-9_]+-\d+/;
  const caseOpen = () => CASE_URL.test(location.pathname + location.search) || !!document.querySelector(CASE_VIEW);
  // The create form: a pop-up with a Summary box and a Create button, that isn't a case view.
  const CREATE_SUBMIT = '[data-testid="issue-create.common.ui.footer.create-button"], #create-issue-submit';
  const isCreateForm = (x) => x.getClientRects().length && !!x.querySelector(SUMMARY) && !x.querySelector(CASE_VIEW) &&
    (!!x.querySelector(CREATE_SUBMIT) || [...x.querySelectorAll('button')].some((b) => /^create$/i.test(b.textContent.trim())));
  function createDialog() {
    const m = dialogMemo, age = Date.now() - m.at;
    if (m.d && age < 25 && m.d.isConnected) return m.d; // same update: no need to check again
    // Kept for up to a second while it's still on screen; then the page is looked at again (6.9: before, each call
    // moved the clock on, so a form Jira drew again for another layout was never found while the old one stayed).
    if (m.d && age < 1000 && m.d.isConnected && m.d.getClientRects().length) return m.d;
    if (!m.d && age < 25) return null;
    // Of several create forms on the page, the one whose Summary is showing (6.9); otherwise the first, as before.
    const forms = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].filter(isCreateForm);
    // Showing = laid out and not visibility:hidden (an old form Jira hides while it draws the new one still has a layout).
    const shows = (e) => e.getClientRects().length > 0 && (typeof e.checkVisibility !== 'function' || e.checkVisibility({ visibilityProperty: true }));
    const d = forms.find((x) => [...x.querySelectorAll(SUMMARY)].some(shows)) || forms[0] || null;
    dialogMemo = { at: Date.now(), d };
    return d;
  }

  // The account's email address: from Jira, or from the person's People record in Assets
  // when Jira keeps the email private.
  function accountEmail(user) {
    if (user.emailAddress) return user.emailAddress;
    const hit = state.attrs.find((a) => norm(a.name) === norm(CONFIG.PEOPLE_EMAIL_ATTRIBUTE));
    return hit && /@/.test(hit.value) ? hit.value.trim() : '';
  }

  // Which search finds an account fastest in Jira's Reporter list, remembered for this session:
  // locations (Store356 / Rest356 / Tireshop356) by name, since Jira often can't search customer
  // emails; people by email. If the other kind works instead, that's used first from then on.
  const firstQuery = { location: 'name', person: 'email' };

  // Sets Jira's Reporter to this account. First choice: click them in Jira's own list if it's already
  // open with them in it. Otherwise search (name or email, whichever usually works for this kind of
  // account) and pick them as soon as they're listed. If Jira finishes searching without listing them,
  // the other search is tried straight away rather than after a long wait.
  async function fillReporter(dialog, user, email) {
    const R = CONFIG.REPORTER;
    // Jira can swap the Reporter box out while it redraws, so the current one is looked up each time.
    const form = () => (dialog.isConnected ? dialog : createDialog() || dialog);
    const box = () => reporterInput(form()); // 6.13: in whichever view the form is in now
    if (!box()) return 'the Reporter field isn’t on this form';
    const name = user.displayName || '';
    const said = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const current = () => {
      const v = reporterValue(form());
      return v ? v.textContent.trim() : '';
    };
    // An account with a name counts as set only when Reporter shows that name. Jira also offers the typed
    // email itself as an option (a new customer by email); that only shows the email, so it never counts.
    const isSet = () => { const c = said(current()); return !!c && (name ? c === said(name) : !!email && c.includes(said(email))); };
    if (isSet()) return ''; // already right

    const visibleOpts = () => [...document.querySelectorAll(R.option)].filter((o) => o.isConnected && o.getClientRects().length);
    // The real account is listed under its name; the email is only used to match an account with no name.
    const matches = (o) => {
      const t = said(o.textContent);
      return name ? t.includes(said(name)) : !!email && t.includes(said(email));
    };
    const loading = () => !!document.querySelector('[class*="fabric-user-picker__menu"] [class*="loading"], [class*="fabric-user-picker__loading"]');
    const pick = async (opt) => {
      for (const type of ['mousedown', 'mouseup', 'click']) {
        opt.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
      }
      return waitFor(isSet, 2000, 50);
    };

    // 1. Already in Jira's open list?
    const already = visibleOpts().find(matches);
    if (already && (await pick(already))) return '';

    // 2. Search: the kind of search that works for this kind of account first, then the other.
    const kind = Store && (Store.parseStoreText(name) || Store.parseStoreText(email)) ? 'location' : 'person';
    const byName = name, byEmail = email || '';
    const order = (firstQuery[kind] === 'email' ? [byEmail, byName] : [byName, byEmail]).filter(Boolean);
    const queries = [...new Set(order)];
    let redos = 0; // searches restarted because Jira replaced the Reporter box mid-search
    for (let qi = 0; qi < queries.length; qi++) {
      const query = queries[qi];
      const last = qi === queries.length - 1;
      const input = box();
      if (!input) return 'the Reporter field isn’t on this form';
      const control = input.closest(R.control) || input;
      const quick = await quickFill(input, query); // in one go, without moving the cursor (when it's on)
      if (!quick) {
        input.focus();
        if (input.getAttribute('aria-expanded') !== 'true') {
          control.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        }
        if (Store && Store.typeInto) await Store.typeInto(input, query); // paste, then press the last key
        else { setNativeValue(input, ''); setNativeValue(input, query); }
      }
      await sleep(quick ? 40 : 120); // Jira starts its search
      // Pick as soon as the right account has been listed for two checks in a row (so a list that's still
      // being redrawn is never clicked). Once Jira has finished and still doesn't list them for about half
      // a second (an empty list, or other people), move on to the other search. The last search waits longer.
      let misses = 0, seen = null;
      const opt = await waitFor(() => {
        if (!input.isConnected) return 'redrawn'; // Jira replaced the box: search again in the new one
        if (loading()) { misses = 0; seen = null; return null; }
        const opts = visibleOpts();
        const hit = opts.find(matches);
        if (!hit) { seen = null; return ++misses >= (last ? 50 : 5) ? 'none' : null; }
        misses = 0;
        if (hit === seen) return hit;
        seen = hit;
        return null;
      }, last ? 6000 : 3000, 100);
      if (opt === 'redrawn' && redos++ < 3) { await sleep(150); qi--; continue; }
      if (opt && opt !== 'none' && opt !== 'redrawn' && (await pick(opt))) {
        firstQuery[kind] = query === byEmail ? 'email' : 'name'; // start with this next time
        return '';
      }
    }
    if (box()) setNativeValue(box(), ''); // leave the field as it was (no Esc: that would close the form)
    return `couldn’t pick ${email || name} in Jira’s Reporter list`;
  }


  // Jira's Team list also offers "+ Create a team"; that entry (or any "+ …" entry) is never picked (6.2).
  const tidyText = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // Jira's "nothing found" card in the Team list (with its Create a team button) counts as one too (6.4).
  const isCreateEntry = (o) => {
    if (o.closest(CONFIG.TEAM_EMPTY_STATE) || o.querySelector(CONFIG.TEAM_EMPTY_STATE)) return true;
    const t = tidyText(o.textContent); return t.startsWith('+') || /\bcreate\s+(a\s+)?(new\s+)?team\b/i.test(t);
  };
  // ---------- Team: never "Create a team" (6.4) ----------
  // 6.2 and 6.3 took "Create a team" for an entry in the list. It's Jira's empty-list card, shown when the Team search
  // finds nothing: a "no options" notice with a Create a team button. No option is clicked there, but 6.3 kept that
  // list open over the form for up to ~17 s (8 s waits, and clearing the search text re-opened it), so a click or
  // key meant for the form could land on the button. Now the try stops as soon as the card shows for our search,
  // the list is closed, and the button can't be pressed while the Team default runs.
  const onScreen = (e) => !!e && e.isConnected && e.getClientRects().length > 0;
  // The Team list shows its empty card (or, while Team has the cursor, any "no options" notice: only its list is open then).
  const teamListEmpty = (input) => [...document.querySelectorAll(CONFIG.TEAM_EMPTY_STATE)].some(onScreen) ||
    (!!input && document.activeElement === input && [...document.querySelectorAll('[class*="menu-notice--no-options"]')].some(onScreen));
  const pickerLoading = () => [...document.querySelectorAll('[class*="menu-notice--loading"], [class*="fabric-user-picker__loading"], [class*="fabric-user-picker__menu"] [class*="loading"]')].some(onScreen);
  // Closes a picker's list without Escape (that would close the whole form): the box loses the cursor, and Jira
  // closes the list and drops the search text. (Clearing the text with an input event re-opens the list instead.)
  // With quick fill the list can be open while the box doesn't have the cursor: it gets the cursor for a moment, then
  // loses it, and the cursor goes back to where you had it.
  const closePickerList = (input) => {
    if (!input) return;
    try {
      if (document.activeElement === input) { input.blur(); return; }
      if (input.getAttribute('aria-expanded') !== 'true') return;
      const was = document.activeElement;
      input.focus({ preventScroll: true });
      input.blur();
      if (was && was !== document.body && was.isConnected) was.focus({ preventScroll: true });
    } catch (_) { /* fine */ }
  };
  // While a Team default runs (and 3 s after), a click or Enter on the list's Create a team button is stopped.
  // Any other time it's left alone, so you can still make a team yourself. Counted, so a default for a newer form
  // starting before an older one ends keeps the guard on.
  let teamGuardRuns = 0, teamGuardUntil = 0;
  const teamGuardOn = () => teamGuardRuns > 0 || Date.now() < teamGuardUntil;
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown']) {
    document.addEventListener(type, (e) => {
      if (!teamGuardOn() || !(e.target instanceof Element) || !e.target.closest(CONFIG.TEAM_CREATE_BUTTON)) return;
      if (type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      rec('guard', { type, trusted: e.isTrusted, el: recEl(e.target) });
      if (type === 'click' || type === 'keydown') {
        teamLog('Team: the list’s “Create a team” button was stopped (the Team default is running)');
        closePickerList(document.querySelector(CONFIG.TEAM_INPUT));
      }
    }, true);
  }
  // A Create a team window (not the create form). anyState: also one that's off screen or already removed (recorder).
  function isCreateTeamWindow(d, anyState = false) {
    if ((!anyState && !onScreen(d)) || d.querySelector(SUMMARY)) return false; // never the create form
    return /create-?team/i.test(d.getAttribute('data-testid') || '') ||
      [...d.querySelectorAll('h1, h2, h3, [data-testid*="title" i]')].some((h) => /^create (a )?team$/i.test(tidyText(h.textContent)));
  }
  // Jira's Create a team window (not the create form), if one is open.
  function createTeamWindow() {
    return [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].find((d) => isCreateTeamWindow(d)) || null;
  }
  // If a Create a team window opens while the Team default runs, it's closed with its own Cancel (or Close) button.
  // Never Escape: that could close the create form behind it. No button: an orange note asks you to close it.
  const teamWindowsSeen = new WeakSet();
  async function closeCreateTeamWindow() {
    const w = createTeamWindow();
    if (!w || teamWindowsSeen.has(w)) return;
    teamWindowsSeen.add(w);
    const btn = [...w.querySelectorAll('button')].find((b) => /^cancel$/i.test(tidyText(b.textContent))) ||
      w.querySelector('button[aria-label="Close" i], button[aria-label*="close" i], button[data-testid*="close" i]');
    recStep('Team: a Create a team window is open', { el: recEl(w), cancelButton: recEl(btn) });
    if (!btn) { pageToast('Call Handler: Jira opened “Create a team”. Close it with its Cancel button; your case is still open behind it.', 'warn'); return; }
    for (const type of ['mousedown', 'mouseup', 'click']) btn.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
    const gone = await waitFor(() => !onScreen(w), 2000, 100);
    teamLog(gone ? 'Team: Jira’s Create a team window opened and was closed' : 'Team: Jira’s Create a team window didn’t close');
    if (!gone) pageToast('Call Handler: Jira opened “Create a team”. Close it with its Cancel button; your case is still open behind it.', 'warn');
  }
  // An option named exactly `wanted`: its whole text, or one part of it (a name with a line under it, e.g. members),
  // or the text sitting directly in one of its boxes beside that line.
  const ownText = (e) => tidyText([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''));
  const namedExactly = (o, wanted) => {
    if (isCreateEntry(o)) return false;
    const w = tidyText(wanted);
    return [o, ...o.querySelectorAll('*')].some((e) => tidyText(e.textContent) === w || ownText(e) === w);
  };
  // The element showing a picker's chosen value (6.3). Jira's user pickers (Reporter, Team) sit in
  // .fabric-user-picker__control, which a "-control" match misses, and a filled box's input doesn't point at its
  // value with aria-describedby, so 6.2 read a Team showing "Helpdesk (Tier 2)" as empty and typed into it again.
  // Order: the box's own value by id (react-select-team-input → react-select-team-single-value), then aria-describedby,
  // then the single value inside its control.
  function valueBox(input) {
    if (!input) return null;
    const c = input.closest('.fabric-user-picker__control, [class*="-control"]');
    const ids = [/-input$/.test(input.id || '') ? input.id.replace(/-input$/, '-single-value') : '',
      ...(input.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => /single-value$/.test(id))];
    for (const id of ids.filter(Boolean)) {
      const v = document.getElementById(id);
      if (v && (!c || c.contains(v))) return v;
    }
    return (c && c.querySelector('.fabric-user-picker__single-value, [class*="ingle-value"], [class*="ingleValue"]')) || null;
  }
  // The box shows exactly this name (a "Create a team" entry never counts).
  const showsExactly = (input, wanted) => { const v = valueBox(input); return !!v && namedExactly(v, wanted); };
  // setJiraSelect's answer when it left the box alone because you're using the form (quickOnly).
  const PICK_SKIPPED = 'skipped: the form is in use';

  // Sets one of Jira's dropdowns (Space, Work Type) on the create form to the option with this text.
  // inputSel: the picker's input (or a selector for it). search: what to type (default: the plain name).
  // typed: press the keys for real (people-picker style boxes, like Reporter and Team, only search on key presses).
  // quickOnly: only fill it if quick fill can (never take the cursor), e.g. Team once you've started using the form.
  // exactName (Team): only the option with exactly this name, never "+ Create a team", and only once the same
  // option has been listed for two checks in a row (a list still being redrawn is never clicked). No match: left empty.
  // It's done only when the box itself shows exactly that name (6.3), and the option is checked again just before the click.
  async function setJiraSelect(inputSel, wanted, fieldName, search = null, typed = false, quickOnly = false, exactName = false) {
    const dialog = createDialog();
    const input = typeof inputSel === 'string' ? dialog && dialog.querySelector(inputSel) : inputSel;
    if (!input) return `the ${fieldName} field isn’t on this form`;
    // exactName: the box as it is now (Jira can swap it out after a pick).
    const box = () => {
      const d = createDialog();
      return input.isConnected || !input.id || !d ? input : d.querySelector(`#${CSS.escape(input.id)}`) || input;
    };
    if (exactName && showsExactly(input, wanted)) return '';
    const valueId = (input.getAttribute('aria-describedby') || '').split(/\s+/).find((id) => /single-value$/.test(id)) ||
      input.getAttribute('aria-describedby');
    const current = () => {
      const v = valueId && document.getElementById(valueId);
      if (v) return v.textContent.trim();
      const c = input.closest('[class*="-control"]'); // otherwise: what the box shows
      const sv = c && c.querySelector('[class*="ingle-value"], [class*="ingleValue"]');
      return sv ? sv.textContent.trim() : '';
    };
    if (!exactName && (current() === wanted || (typed && current().includes(wanted)))) return '';

    const control = input.closest('[class*="-control"]') || input;
    // Search with the plain name: no "[System]" in front, no "(KEY)" at the end (or the search text given).
    const query = search || wanted.replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\([A-Z][A-Z0-9_]+\)\s*$/, '');
    // When the full search text went in (6.5): quick fill pastes it all at once, at the start; typing pastes all but the
    // last letter and presses that last, just before typeInto returns (so 30 ms back is after the paste).
    const typeStart = Date.now();
    let fullTextAt = typeStart;
    // exactName (Team, 6.6): Blake's 6.5 recorder log showed the Team box ignores a pasted search (quick fill's
    // insertFromPaste): the list stayed on its "nothing found" card or showed Jira's unfiltered 50 teams. Typed by hand
    // it filtered to 3. So Team is typed one letter at a time with the cursor in the box; quick fill is used for it only
    // when the cursor can't be taken (you're using the form).
    const viaQuick = exactName && !quickOnly ? false : await quickFill(input, query); // in one go, without moving the cursor
    if (!viaQuick) {
      if (quickOnly) return PICK_SKIPPED;
      control.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      input.focus();
      let lastAt = 0;
      if (typed && Store && Store.typeInto) lastAt = await Store.typeInto(input, query, exactName ? 'type' : undefined); // paste, then press the last key (Team: every key)
      else setNativeValue(input, query);
      fullTextAt = Math.max(typeStart, typeof lastAt === 'number' && lastAt ? lastAt - 5 : Date.now() - 30);
    }

    const prefix = valueId && /-single-value$/.test(valueId) ? valueId.replace(/-single-value$/, '-option') : null;
    // exactName: also the box's own options by id (react-select-team-input → react-select-team-option-…).
    const base = exactName && /-input$/.test(input.id || '') ? input.id.replace(/-input$/, '-option') : null;
    let seen = null; // exactName: the option found on the last check
    let emptySince = 0; // exactName: when the list's "nothing found" card started showing for our search (6.4)
    // exactName (6.5): Jira shows the same "nothing found" card while its Team search hasn't answered yet (and when it
    // never ran), and 6.4 took 1.5 s of that card as "found nothing", closed the list and left the search text behind.
    // Now "found nothing" needs Jira's own Team search to have answered since the typing (teamNet, from the page's
    // requests). While one is out, it waits. None seen at all: the last letter is typed again once (what you'd do by
    // hand); still no answer: the try stops once the card has shown for TEAM_NO_ANSWER_MS. A Create a team window on
    // screen pauses everything until it's closed. 6.7: a search that answered with nothing also gets that one retype
    // (once the card has held still) before the try ends.
    // typedAt: when the full search text went in. Only a Team search started since then answers it.
    let typedAt = fullTextAt, nudged = !exactName || quickOnly; // never retype while you're using the form
    const waitMs = exactName ? CONFIG.TEAM_WAIT_MS || 12000 : 8000;
    let end = Date.now() + waitMs;
    const emptyMs = CONFIG.TEAM_EMPTY_MS || 1500, nudgeMs = CONFIG.TEAM_NUDGE_MS || 1200, noAnswerMs = CONFIG.TEAM_NO_ANSWER_MS || 4000;
    const settleMs = CONFIG.TEAM_SETTLE_MS || 600;
    // exactName (6.6): the list counts as changing until its options have stayed the same for settleMs. In the 6.5 log
    // the "nothing found" card turned into 50 options 250 ms after Jira's search answered; nothing is judged mid-change.
    let listSig = null, listChangedAt = Date.now(), lastReal = 0, nudgeWhy = '';
    let emptyAnswered = false; // exactName (6.7): Jira's search for the full text already answered with nothing (then retyped)
    if (exactName) recStep(`${fieldName}: search typed`, { len: query.length, how: viaQuick ? 'quick fill (pasted)' : 'typed one letter at a time', searchesOut: teamSearchesOut(), box: recEl(box()) });
    let option = null;
    for (;;) {
      option = await waitFor(() => {
        const sel = prefix ? `[id^="${prefix}"]` : base ? `[role="option"], [id^="${base}"]` : '[role="option"]';
        const opts = [...document.querySelectorAll(sel)].filter((o) => o.getClientRects().length);
        if (!exactName) return opts.find((o) => o.textContent.trim() === wanted) || opts.find((o) => o.textContent.includes(wanted)) || null;
        if (createTeamWindow()) { emptySince = 0; seen = null; return null; } // wait until that window is closed (6.5)
        // Real options only: never the "nothing found" notice or anything in it (6.4).
        const real = opts.filter((o) => !o.closest(`[class*="menu-notice"], ${CONFIG.TEAM_EMPTY_STATE}`));
        const hit = real.find((o) => namedExactly(o, wanted)) || null;
        const typedIn = tidyText(box().value).toLowerCase() === tidyText(query).toLowerCase();
        // Where things stand (6.6): Team searches still out, one sent since the (last) typing has answered (one sent
        // before it never counts), and whether the list has stopped changing.
        const out = teamSearchesOut();
        const answered = teamNet.answeredStart >= typedAt;
        const searchSeen = teamNet.lastStart >= typedAt;
        const sig = real.length + ':' + real.map((o) => o.id || tidyText(o.textContent).slice(0, 24)).join('|');
        if (sig !== listSig) { listSig = sig; listChangedAt = Date.now(); }
        // Steady = unchanged for settleMs since it last changed AND since the last Team search answered (the list is
        // redrawn a moment after the answer, so a list that sat still while the search was out doesn't count yet).
        const steady = Date.now() - Math.max(listChangedAt, teamNet.answeredAt || 0) >= settleMs && !pickerLoading();
        lastReal = real.length;
        // No Team search went out after the typing: type the last letter again once (6.5; 6.6: whatever the list shows).
        if (!hit && !nudged && !searchSeen && out === 0 && Date.now() - typedAt >= nudgeMs) { nudgeWhy = 'no Team search went out after typing'; return 'nudge'; }
        // Already retyped and still no Team search after it: judge the list as it stands, once it has held still.
        if (!hit && nudged && !searchSeen && out === 0 && real.length && typedIn && steady && Date.now() - typedAt >= nudgeMs) return 'no-match';
        if (!hit && typedIn && !pickerLoading() && teamListEmpty(box())) {
          if (out > 0) emptySince = 0; // Jira's Team search is still out: not "nothing found" yet
          else {
            if (!emptySince) {
              emptySince = Date.now();
              recStep(`${fieldName}: the list shows its “nothing found” card`, { answered, sinceTypedMs: emptySince - typedAt });
            }
            const held = Date.now() - emptySince;
            // 6.7: Jira's search for the full text answered with nothing: search once more by typing the last letter
            // again, once the card has held still. Blake's 6.6 log (07:58): the first answer was empty and the list held
            // the card; 6.6 waited 1.5 s, closed the list and began try 2, whose search for the same text found 3 (+3.3 s).
            if (answered && !nudged && held >= settleMs && (steady || held >= emptyMs)) { nudgeWhy = 'Jira’s Team search answered with nothing'; emptyAnswered = true; return 'nudge'; }
            // After that retype the card still showing counts as "found nothing" too, even if no new search goes out.
            if ((answered || emptyAnswered) && held >= emptyMs) return 'empty';
            if (!answered && held >= noAnswerMs) return 'no-answer';
          }
        } else emptySince = 0;
        // Options showing, none named exactly the team, and the search for the full text has answered with the list
        // steady: it isn't there (one retype first, the way you'd wake the search up by hand).
        if (!hit && real.length && typedIn && out === 0 && answered && steady) {
          if (!nudged) { nudgeWhy = `the answered list (${real.length} options) has no “${wanted}”`; return 'nudge'; }
          return 'no-match';
        }
        // Click only once the same option has been listed twice, nothing is still loading, and the search for the full
        // text has answered (or, if no Team search is ever seen, the list has held still).
        if (hit && hit === seen && out === 0 && (answered || (!searchSeen && steady))) return hit;
        seen = hit;
        return null;
      }, Math.max(0, end - Date.now()), 80);
      if (option !== 'nudge') break;
      // Type the last letter again (only in a box that has the cursor, so quick fill never moves it).
      nudged = true;
      const b = box();
      if (!(Store && Store.retypeLast) || document.activeElement !== b) continue;
      teamLog(`${fieldName}: ${nudgeWhy}; typing the last letter again`);
      const pressedAt = await Store.retypeLast(b);
      // retypeLast presses the letter just before it returns (6.6: it returns when).
      typedAt = typeof pressedAt === 'number' && pressedAt ? pressedAt - 5 : Date.now() - 30; emptySince = 0; seen = null;
      end = Math.max(end, Date.now() + 5000);
    }
    if (option === 'empty' || option === 'no-answer') {
      closePickerList(box()); // close the list (and its Create a team button) straight away
      if (option === 'empty') {
        teamLog(`${fieldName}: Jira’s Team search answered with nothing for “${query}” (its “Create a team” card); the list was closed`);
        return `Jira’s ${fieldName} search found nothing for “${query}”`;
      }
      teamLog(`${fieldName}: Jira’s Team search didn’t answer for “${query}” (${teamNet.lastStart >= typedAt ? 'a search went out' : 'no search went out'}); the list was closed`);
      return `Jira’s ${fieldName} search didn’t answer for “${query}”`;
    }
    if (!option || option === 'no-match') {
      // exactName: close the list; clearing the text would re-open it on the empty card (6.4).
      if (exactName) closePickerList(box());
      else setNativeValue(input, ''); // clear the search text (an Escape key would close the whole form)
      if (exactName) {
        teamLog(option ? `${fieldName}: Jira’s Team search answered and the list held still, but no option is named exactly “${wanted}” (create entries are never picked)`
          : `${fieldName}: no option named exactly “${wanted}” within ${Math.round(waitMs / 1000)} s (create entries are never picked)`,
        { searchesOut: teamSearchesOut(), answered: teamNet.answeredStart >= typedAt, options: lastReal });
      }
      return `“${wanted}” wasn’t in the ${fieldName} list`;
    }
    // exactName: the option must still be the wanted one (never a create entry) at the moment it's clicked.
    if (exactName && (!option.isConnected || !namedExactly(option, wanted) || option.closest(CONFIG.TEAM_EMPTY_STATE))) {
      closePickerList(box());
      return `the ${fieldName} list changed just before the click`;
    }
    if (exactName) recStep(`${fieldName}: clicking the option named exactly “${wanted}”`, { picked: tidyText(wanted), el: recEl(option), options: lastReal, answered: teamNet.answeredStart >= typedAt });
    for (const type of ['mousedown', 'mouseup', 'click']) {
      option.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
    }
    const ok = await waitFor(() => exactName ? showsExactly(box(), wanted) : current() === wanted || current().includes(wanted), 4000, 60);
    if (exactName) recStep(`${fieldName}: ${ok ? 'the box shows it' : 'the box didn’t change'}`);
    if (!ok && exactName) closePickerList(box()); // don't leave the list (or the search text) open
    return ok ? '' : `${fieldName} didn’t change to “${wanted}”`;
  }

  // ---------- Linked work items: the Global Tickets "Add" button ----------
  // Sets the link type (first box) to CONFIG.GLOBAL_TICKETS_LINK_TYPE, then searches the work-item box (second
  // box) for the ticket's key and picks the result for exactly that key (LSM-1201, never LSM-12010).
  const LINK_TYPE_INPUT = '#issuelinks-field';
  let linkBusy = false;

  function linkIssueInput(dialog) {
    const byLabel = dialog.querySelector('input[aria-label*="link work items" i]');
    if (byLabel) return byLabel;
    // Otherwise: the next search box after the link type box, in the same field.
    const type = dialog.querySelector(LINK_TYPE_INPUT);
    if (!type) return null;
    const boxes = [...dialog.querySelectorAll('input[role="combobox"]')];
    const next = boxes[boxes.indexOf(type) + 1];
    return next && type.closest('div[class]').parentElement.contains(next) ? next : (next || null);
  }

  async function addLinkedTicket(key, btn, summary = '') {
    if (linkBusy) return;
    const dialog = createDialog();
    if (!dialog) return;
    const keyRe = new RegExp(`(^|[^A-Z0-9-])${key.replace(/[-]/g, '\\-')}(?![0-9])`, 'i');
    const squash = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    // The Major Incident's own entry in Jira's list shows its key AND its subject (as listed in Global Tickets).
    // The subject is matched by its main words, so small differences in how the list shows it don't matter.
    // Anything else with the key in it (such as Jira offering the typed text as a plain entry, which only adds a
    // tag) is never picked.
    const words = squash(summary).split(/[^a-z0-9]+/).filter((w) => w.length >= 3).slice(0, 6);
    const isTheTicket = (t) => {
      if (!keyRe.test(t) || !words.length) return false;
      const x = squash(t);
      return words.filter((w) => x.includes(w)).length >= Math.min(2, words.length);
    };
    const isWorkItem = (t) => keyRe.test(t) && squash(t).replace(key.toLowerCase(), '').replace(/[^a-z0-9]+/g, '').length >= 3;
    const done = () => { btn.textContent = 'Added ✓'; btn.classList.add('done'); btn.disabled = true; };

    // The entries in the box (react-select "multi value" chips), each checked on its own. Jira may show a linked
    // work item as just its key, so any entry with the key counts.
    const chips = (box) => {
      const c = box && (box.closest('[class*="-control"]') || box.parentElement);
      if (!c) return [];
      const found = [...c.querySelectorAll('[class*="ultiValue"], [class*="ulti-value"]')]
        .filter((el) => !el.parentElement.closest('[class*="ultiValue"], [class*="ulti-value"]')); // outermost only
      return found.length ? found : [...c.querySelectorAll('*')].filter((el) => el !== box && !el.children.length);
    };
    const current = () => linkIssueInput(createDialog() || dialog);
    const inBox = () => chips(current()).filter((el) => keyRe.test(el.textContent)).length;

    const input = linkIssueInput(dialog);
    if (!input || !dialog.querySelector(LINK_TYPE_INPUT)) {
      pageToast('The Linked work items field isn’t on this form. Turn it on in Configure fields.', 'warn', 8000);
      return;
    }
    if (inBox()) { done(); return; } // already in Linked work items

    linkBusy = true;
    btn.disabled = true;
    btn.textContent = 'Adding…';
    try {
      // 1. The first box: the link type. Then give Jira a moment, in case it redraws the field.
      const why = await setJiraSelect(LINK_TYPE_INPUT, CONFIG.GLOBAL_TICKETS_LINK_TYPE, 'link type');
      if (why) throw new Error(why);
      await sleep(400);

      // 2. The second box: search for the ticket and pick its own entry. It's left in the box (never taken out);
      // if Jira clears it again straight away, it's added again (3 tries).
      let added = false;
      for (let attempt = 1; attempt <= 3 && !added; attempt++) {
        const box = current();
        if (!box) throw new Error('the Linked work items box disappeared');
        const ctl = box.closest('[class*="-control"]') || box.parentElement;
        ctl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        box.focus();
        setNativeValue(box, key);
        const prefix = box.id ? box.id.replace(/-input$/, '-option') : null;
        // Wait until Jira's list shows the ticket's own entry (key and subject), steadily for two checks in a row.
        // (Without a subject to match, fall back to an entry with the key plus more text, after Jira has searched.)
        const started = Date.now();
        let seen = null;
        const option = await waitFor(() => {
          const opts = [...document.querySelectorAll(prefix && prefix !== box.id ? `[id^="${prefix}"]` : '[role="option"]')]
            .filter((o) => o.getClientRects().length);
          const best = opts.find((o) => isTheTicket(o.textContent)) ||
            (!words.length && Date.now() - started > 2500 ? opts.find((o) => isWorkItem(o.textContent)) : null) || null;
          if (best && best === seen) return best;
          seen = best;
          return null;
        }, 15000, 150);
        if (!option) {
          log('Linked work items: no entry for', key, 'among', [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent.trim()).slice(0, 6));
          setNativeValue(box, ''); // clear the search, so nothing is added (no Esc: that would close the form)
          throw new Error(`Jira’s list didn’t show ${key} as a work item`);
        }
        const before = inBox();
        for (const type of ['mousedown', 'mouseup', 'click']) option.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
        // It's in when an entry with the key appears; then make sure it holds for a moment.
        if (!(await waitFor(() => inBox() > before, 4000, 100))) continue;
        await sleep(1500);
        added = inBox() > before;
        if (!added) log('Linked work items:', key, 'was cleared again by Jira; adding it again (try', attempt + 1, ')');
      }
      if (!added) throw new Error(`Jira kept clearing ${key} from Linked work items`);
      done();
      pageToast(`${key} linked: this case ${CONFIG.GLOBAL_TICKETS_LINK_TYPE} ${key}.`, true, 4000);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Add';
      pageToast(`Couldn’t add ${key}: ${err.message}.`, 'error', 8000);
    } finally {
      linkBusy = false;
    }
  }



  // ---------- "More fields": Request type and Description at the bottom of the form ----------
  const MORE_ID = 'bk-ch-more';

  // The outermost wrapper of the field with this label (climbs until the next level holds another field).
  function fieldWrapper(modal, labelText) {
    const want = (e) => labelName(e) === labelText.toLowerCase();
    const ours = (e) => e.closest(`#${REPLY_ID}, #${PANEL_ID}, #${MORE_ID}`);
    const label =
      [...modal.querySelectorAll('label')].find((e) => want(e) && !ours(e)) ||
      [...modal.querySelectorAll('legend, span, div')].find((e) => want(e) && !ours(e) && !e.querySelector('label, legend, span, div'));
    if (!label) return null;
    const otherLabel = (el) =>
      [...el.querySelectorAll('label')].some((l) => l !== label && !l.contains(label) && l.textContent.trim() && !ours(l));
    let el = label;
    while (el.parentElement && el.parentElement !== modal && !otherLabel(el.parentElement)) el = el.parentElement;
    return el !== label && el.parentElement !== modal ? el : null;
  }

  function setMoreOpen(open) {
    document.documentElement.classList.toggle('bk-ch-more-open', open);
    const b = document.querySelector(`#${MORE_ID} button`);
    if (b) b.setAttribute('aria-expanded', String(open));
  }

  function organizeFields(dialog) {
    if (!CONFIG.MORE_FIELDS.length) return;
    // Already sorted out and nothing was redrawn? Skip the (slow) search for the labels.
    const moved = dialog.querySelectorAll('[data-bk-moved]');
    const more = document.getElementById(MORE_ID);
    if (moved.length >= CONFIG.MORE_FIELDS.length && more && dialog.contains(more)) {
      if ([...moved].some((w) => w.querySelector('[aria-invalid="true"]'))) setMoreOpen(true);
      return;
    }
    const found = [];
    for (const name of CONFIG.MORE_FIELDS) {
      const w = norm(name) === 'description' ? findDescriptionField(dialog) || fieldWrapper(dialog, name) : fieldWrapper(dialog, name);
      if (w) found.push({ name, w });
    }
    if (!found.length) return;
    for (const { w } of found) {
      if (!w.hasAttribute('data-bk-moved')) w.setAttribute('data-bk-moved', '1');
      if (!w.parentElement.hasAttribute('data-bk-flex')) w.parentElement.setAttribute('data-bk-flex', '1');
    }
    // The "More fields" button goes at the end of the first moved field's group.
    const parent = found[0].w.parentElement;
    let box = more;
    if (!box) {
      box = document.createElement('div');
      box.id = MORE_ID;
      box.innerHTML = `<button type="button" aria-expanded="false"><span class="chev" aria-hidden="true">▸</span>More fields
        <small></small></button>`;
      box.querySelector('button').addEventListener('click', () =>
        setMoreOpen(!document.documentElement.classList.contains('bk-ch-more-open')));
    }
    box.querySelector('small').textContent = found.map((f) => f.name).join(', ');
    if (box.parentElement !== parent) parent.appendChild(box);
    // If Jira flags a problem in a tucked-away field (e.g. a required one left empty), open the section.
    if (found.some(({ w }) => w.querySelector('[aria-invalid="true"]'))) setMoreOpen(true);
  }

  function unorganizeFields() {
    for (const row of document.querySelectorAll('[data-bk-flex]')) { // display order set for side-by-side pairs
      for (const k of row.children) if (k.style.order && k.id !== MORE_ID) k.style.removeProperty('order');
    }
    for (const a of ['data-bk-linkrow', 'data-bk-linktype', 'data-bk-linkitems', 'data-bk-half', 'data-bk-hide',
      'data-bk-rtswitch', 'data-bk-rtlabel', 'data-bk-moved', 'data-bk-flex']) {
      document.querySelectorAll(`[${a}]`).forEach((el) => el.removeAttribute(a));
    }
    const more = document.getElementById(MORE_ID);
    if (more) more.remove();
    setMoreOpen(false);
  }

  // ---------- Tidying Jira's form: side-by-side fields, hidden text, the request type switch ----------
  const CONTROLS = 'input:not([type=hidden]), textarea, select, [role="combobox"], [contenteditable="true"]';
  const notOurs = (e) => !e.closest(`#${REPLY_ID}, #${PANEL_ID}, #${MORE_ID}, #bk-ch-rep-list`);
  const cleanText = (t) => String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

  // Elements (closest to the text) containing any of `needles`, inside root but not ours.
  // Already-hidden text is skipped, so repeat passes do almost nothing.
  function elementsWithText(root, needles) {
    const list = (Array.isArray(needles) ? needles : [needles]).map(cleanText);
    const out = [], hit = new Set();
    // Walks elements and text together, skipping whole branches that are ours or already hidden.
    const SKIP = `#${PANEL_ID}, #${REPLY_ID}, #${MORE_ID}, #bk-ch-rep-list, #bk-ch-rep-input, [data-bk-hide], script, style, svg`;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.nodeType === 1
        ? (n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP)
        : NodeFilter.FILTER_ACCEPT,
    });
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const el = t.parentElement;
      if (!el || out.includes(el)) continue;
      const own = cleanText(t.nodeValue);
      const n = list.find((x) => own.includes(x) || (el.children.length === 0 && cleanText(el.textContent).includes(x)));
      if (n) { out.push(el); hit.add(n); }
    }
    // Text split across tags (e.g. bold phrases): the smallest element holding it all.
    const rest = list.filter((x) => !hit.has(x));
    if (rest.length) {
      const all = [...root.querySelectorAll('p, div, span, em, strong')].filter((e) => {
        if (!notOurs(e) || e.closest('[data-bk-hide]')) return false;
        const txt = cleanText(e.textContent);
        return txt.length < 600 && rest.some((x) => txt.includes(x));
      });
      out.push(...all.filter((e) => !all.some((o) => o !== e && e.contains(o))));
    }
    return out;
  }

  // Anything that is, or holds, a form field. Text hiding never climbs into these, even while Jira is
  // redrawing a field and its input is briefly missing.
  const FIELDISH = `${CONTROLS}, label, legend, h1, h2, h3, [data-bk-half], [data-bk-moved], [class*="-control"], ` +
    `[class*="singleValue"], [id$="-single-value"], [data-testid*="field" i]`;
  const isFieldish = (e) => e.matches('[data-bk-half], [data-bk-moved]') || !!e.querySelector(FIELDISH);

  // The block to hide around a piece of text: a link or button on its own (e.g. "Learn about work
  // types"), otherwise climb while the parent adds no field and little other text.
  function blockAround(el, dialog) {
    const link = el.closest('a, button');
    if (link && dialog.contains(link)) return link;
    const len = cleanText(el.textContent).length;
    while (el.parentElement && el.parentElement !== dialog) {
      const p = el.parentElement;
      if (isFieldish(p)) break;
      if (cleanText(p.textContent).length > len * 1.5 + 20) break;
      el = p;
    }
    return el;
  }

  // The field wrapper holding `start`: climb until the next level up holds a second field label.
  function outerField(dialog, start) {
    const labels = (x) => [...x.querySelectorAll('label')].filter(notOurs).length;
    let el = start;
    while (el.parentElement && el.parentElement !== dialog && labels(el.parentElement) <= 1) el = el.parentElement;
    return el.parentElement && el.parentElement !== dialog ? el : null;
  }

  const lastTidy = new WeakMap();

  // A field's outer wrapper, found by its own input where there's a known one, else by its label.
  function pairField(dialog, name) {
    const n = norm(name);
    const sel = n === 'space' ? CONFIG.SPACE_INPUT : n === 'worktype' ? CONFIG.WORK_TYPE_INPUT
      : n === 'team' ? CONFIG.TEAM_INPUT : null;
    const input = n === 'reporter' ? reporterInput(dialog) : sel && dialog.querySelector(sel); // 6.13: Reporter in any view
    return (input && outerField(dialog, input)) || fieldWrapper(dialog, name);
  }

  // Shows b right after a in their shared flex row (by display order, so Jira's own fields are never moved).
  // The other items keep their order; items the script places itself (More fields) keep theirs.
  const orderSigs = new WeakMap();
  function orderPair(parent, a, b) {
    if (a.nextElementSibling === b) return;
    const kids = [...parent.children];
    const sig = `${kids.length}|${kids.indexOf(a)}|${kids.indexOf(b)}`;
    if (orderSigs.get(parent) === sig) return; // nothing changed since the last time
    orderSigs.set(parent, sig);
    kids.forEach((k, i) => {
      if (k.id === MORE_ID || k.hasAttribute('data-bk-moved')) return; // these have their own order (at the end)
      k.style.order = String(i * 2);
    });
    b.style.order = String(kids.indexOf(a) * 2 + 1);
  }

  // Linked work items: the link type box and the work items box side by side.
  function linkedOnOneLine(dialog) {
    if (!CONFIG.LINKED_ON_ONE_LINE) return;
    const type = dialog.querySelector(LINK_TYPE_INPUT);
    const items = type && linkIssueInput(dialog);
    if (!type || !items) return;
    const a = type.closest('[class*="-control"]') || type, b = items.closest('[class*="-control"]') || items;
    let row = a.parentElement;
    while (row && !row.contains(b)) row = row.parentElement; // the nearest container holding both
    if (!row || !dialog.contains(row) || row.hasAttribute('data-bk-linkrow')) return;
    const branch = (el) => { let x = el; while (x.parentElement !== row) x = x.parentElement; return x; };
    row.setAttribute('data-bk-linkrow', '1');
    branch(a).setAttribute('data-bk-linktype', '1');
    branch(b).setAttribute('data-bk-linkitems', '1');
  }

  function tidyForm(dialog) {
    // 1. Pairs of fields side by side (Space and Work type, Reporter and Team).
    for (const pair of CONFIG.SIDE_BY_SIDE) {
      const [a, b] = pair.map((name) => pairField(dialog, name));
      if (!a || !b || a === b || a.parentElement !== b.parentElement) continue;
      for (const w of [a, b]) if (!w.hasAttribute('data-bk-half')) w.setAttribute('data-bk-half', '1');
      const p = a.parentElement;
      if (!p.hasAttribute('data-bk-flex')) p.setAttribute('data-bk-flex', '1');
      orderPair(p, a, b);
    }
    // 1b. Linked work items on one line.
    linkedOnOneLine(dialog);

    // 2. Keep the "Use request type fields" switch in sync with its copy in More fields.
    syncRequestTypeSwitch(dialog);

    // The checks below are slower, so they run at most every 1.5 s per form, only when Jira has changed
    // the form since the last run, and never while a Reporter / Facility fill is changing it.
    if (storeFilling || reporterFilling || linkBusy || (Store && Store.isBusy())) return;
    const now = Date.now();
    const last = lastTidy.get(dialog) || 0;
    if (now - last < 1500 || (last && lastFormChange < last)) return;
    lastTidy.set(dialog, now);

    // Safety net: if something hidden turns out to hold a field (Jira redrew it), show it again.
    for (const h of dialog.querySelectorAll('[data-bk-hide]:not([data-bk-rtswitch]):not([data-bk-rtlabel])')) {
      if (isFieldish(h)) h.removeAttribute('data-bk-hide');
    }

    // 3. Hide the notice and other clutter text, all in one pass over the form's text.
    for (const el of elementsWithText(dialog, CONFIG.HIDE_TEXT)) {
      const block = blockAround(el, dialog);
      if (!isFieldish(block) && !block.hasAttribute('data-bk-hide')) block.setAttribute('data-bk-hide', '1');
    }

    // 4. Hide "Request type*" and "What's this?" above the Request type field.
    if (CONFIG.HIDE_REQUEST_TYPE_LABEL && !dialog.querySelector('[data-bk-rtlabel]')) {
      const w = fieldWrapper(dialog, 'Request type');
      if (w) {
        const label = [...w.querySelectorAll('label, legend')].find((l) => labelName(l) === 'request type');
        if (label) {
          let row = label;
          while (row.parentElement && row.parentElement !== w && !row.parentElement.querySelector(CONTROLS)) row = row.parentElement;
          row.setAttribute('data-bk-hide', '1');
          row.setAttribute('data-bk-rtlabel', '1');
        }
        for (const el of elementsWithText(w, "What's this?")) {
          const b = el.closest('button, a') || el;
          if (!b.querySelector(CONTROLS) && !b.hasAttribute('data-bk-hide')) b.setAttribute('data-bk-hide', '1');
        }
      }
    }

    // 5. Hide Jira's "Use request type fields" switch where it is (its copy lives in More fields).
    findRequestTypeSwitch(dialog, true);
  }

  // Jira's switch: returns { input, block } or null. hide = also hide its original spot.
  function findRequestTypeSwitch(dialog, hide = false) {
    if (!CONFIG.REQUEST_TYPE_SWITCH_TEXT) return null;
    const marked = dialog.querySelector('[data-bk-rtswitch]');
    if (marked && marked.isConnected) {
      return { input: marked.querySelector('input[type=checkbox], [role="switch"], [role="checkbox"]'), block: marked };
    }
    if (!hide) return null; // the text search runs on the slower pass only
    for (const el of elementsWithText(dialog, CONFIG.REQUEST_TYPE_SWITCH_TEXT)) {
      let block = el;
      while (block.parentElement && block.parentElement !== dialog &&
        !block.querySelector('input[type=checkbox], [role="switch"], [role="checkbox"]')) block = block.parentElement;
      const input = block.querySelector('input[type=checkbox], [role="switch"], [role="checkbox"]');
      if (!input) continue;
      block.setAttribute('data-bk-rtswitch', '1');
      block.setAttribute('data-bk-hide', '1');
      return { input, block };
    }
    return null;
  }

  const switchOn = (input) =>
    input.matches('input') ? input.checked : input.getAttribute('aria-checked') === 'true';

  function syncRequestTypeSwitch(dialog) {
    const more = document.getElementById(MORE_ID);
    const sw = findRequestTypeSwitch(dialog);
    let proxy = more && more.querySelector('.bk-ch-proxy');
    if (!more || !sw || !sw.input) { if (proxy) proxy.remove(); return; }
    if (!proxy) {
      proxy = document.createElement('label');
      proxy.className = 'bk-ch-proxy';
      proxy.innerHTML = '<input type="checkbox"><span></span>';
      proxy.querySelector('span').textContent = CONFIG.REQUEST_TYPE_SWITCH_TEXT;
      proxy.querySelector('input').addEventListener('change', (e) => {
        const real = findRequestTypeSwitch(createDialog() || dialog);
        if (real && real.input && switchOn(real.input) !== e.target.checked) real.input.click();
      });
      more.appendChild(proxy);
    }
    const box = proxy.querySelector('input');
    const on = switchOn(sw.input);
    if (box.checked !== on) box.checked = on;
  }

  // ---------- Locking the fields while the auto-fill runs (6.10) ----------
  // The auto-fill (Space, Work type and Team on open; Reporter from the panel; a store fill) types into Jira's own
  // boxes, so a click or key of yours in the form would land in the middle of it. While any fill is running, your
  // trusted clicks and keys on the form's fields (and the panel, the note box and Create) are ignored; the script's
  // own events are untrusted, so they pass. lockFields() returns the unlock: call it in a `finally`. It is also
  // called for you when the form is gone (attach) and after FILL_LOCK_MAX_MS, so the fields never stay locked.
  const FILL_LOCK_MAX_MS = 60000; // longer than a store call's wait (30 s) plus a Team default that needs two tries
  const fillLocks = new Set();
  let fillGoneAt = 0; // when attach() first saw no create form while a lock was on
  const FILL_LOCKED = 'input, textarea, select, [contenteditable], [role="combobox"], [role="textbox"], [role="switch"], ' +
    '[role="checkbox"], [role="radio"], [role="radiogroup"], .ProseMirror, label, [class*="-control"], [class*="__control"]';
  function lockFields(why) {
    const token = { why };
    fillLocks.add(token);
    injectStyles();
    document.documentElement.classList.add('bk-ch-filling');
    recStep('Fields locked', { why });
    const timer = setTimeout(() => { if (token.release) { recStep('Fields unlocked: time ran out', { why }); token.release(); } }, FILL_LOCK_MAX_MS);
    token.release = () => { // safe to call twice
      clearTimeout(timer);
      if (!fillLocks.delete(token)) return;
      if (!fillLocks.size) document.documentElement.classList.remove('bk-ch-filling');
      recStep('Fields unlocked', { why });
    };
    return token.release;
  }
  function releaseFillLocks(why) {
    if (!fillLocks.size) return;
    recStep('Fields unlocked: ' + why, { n: fillLocks.size });
    [...fillLocks].forEach((t) => t.release());
  }
  // True when this click / key (really yours, not the script's) is on something a running fill needs left alone.
  function fillBlocks(e) {
    if (!fillLocks.size || !e.isTrusted) return false;
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return false;
    if (preloading && !preloadKeep) return false; // the preload's hidden form: the page stays yours
    const d = createDialog();
    if (!d) return false;
    if (t.closest('[role="listbox"], [role="option"]')) return true; // a picker's open list
    if (!d.contains(t)) return false;
    return !!t.closest(`${FILL_LOCKED}, #${PANEL_ID}, #${REPLY_ID}, [id^="tm-jira-close-menu"]`) || isFormCreateButton(t.closest('button'));
  }
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'keydown', 'keypress', 'keyup', 'paste', 'cut', 'drop']) {
    // Added before the "you started using the form" listeners, so a blocked click or key doesn't count as that.
    document.addEventListener(ev, (e) => { if (fillBlocks(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  }

  // ---------- Attaching the panel to the create form ----------
  // Space and Work type defaults are set once each time the create form opens. If Jira swaps the form
  // out while you work (e.g. while a store fill changes Reporter and Facility), they aren't set again,
  // so nothing types into Work type behind a running fill.
  let formOpen = false;
  let formSession = 0, formOpenedAt = 0;
  let defaults = { session: -1, core: false, finished: false };

  // The fields are locked from here to the end (Space, Work type, Team), whatever way it ends (6.10).
  async function applyDefaults(dialog) {
    if (defaults.session === formSession || !CONFIG.SET_DEFAULTS_ON_OPEN) return applyDefaultsRun(dialog);
    const unlock = lockFields('defaults');
    try { await applyDefaultsRun(dialog); } finally { unlock(); }
  }
  async function applyDefaultsRun(dialog) {
    if (defaults.session === formSession) return;
    // core: Space and Work type are done (they can make Jira redraw the form; a store call waits for these).
    // finished: everything is done, Team too.
    defaults = { session: formSession, core: false, finished: false };
    const mine = defaults;
    if (!CONFIG.SET_DEFAULTS_ON_OPEN) { mine.core = true; mine.finished = true; return; }
    const problems = [];
    for (const [sel, want, name] of [
      [CONFIG.SPACE_INPUT, CONFIG.DEFAULT_SPACE, 'Space'],
      [CONFIG.WORK_TYPE_INPUT, CONFIG.DEFAULT_WORK_TYPE, 'Work Type'],
    ]) {
      if (!want) continue;
      const input = dialog.querySelector(sel);
      const valueEl = input && document.getElementById(input.getAttribute('aria-describedby') || '');
      const shown = valueEl ? valueEl.textContent.trim() : '';
      if (shown === want) continue; // already right: nothing to wait for
      if (!input || input.disabled || input.getAttribute('aria-disabled') === 'true') continue; // not ready to change
      try {
        const why = await setJiraSelect(sel, want, name);
        if (why) problems.push(why);
      } catch (e) {
        problems.push(`${name}: ${e.message}`);
      }
      // Jira redraws the form after a change: wait until it's been still for a moment (at most 0.6 s).
      await sleep(60);
      await waitFor(() => Date.now() - lastFormChange >= 150, 600, 40);
    }
    mine.core = true;
    queueTick(); // a store call can fill the Reporter now
    // Team: only when it's empty, so a team already chosen is never changed. During a store call it waits until
    // the Reporter (and Facility) are filled, so the two never type at the same time.
    if (CONFIG.DEFAULT_TEAM && Store && Store.callActive()) await waitFor(() => !Store.callActive() || defaults.session !== formSession, 30000, 100);
    // Typing into Team moves the cursor there, so it's skipped if you've already started using the form
    // (you'd pick the team yourself that once) and otherwise the cursor goes back where it was afterwards.
    const youStarted = () => lastInput > formOpenedAt + 50;
    // (With quick fill on it doesn't move the cursor, so it still runs, as long as quick fill can do it.)
    if (CONFIG.DEFAULT_TEAM && defaults.session === formSession && youStarted() && !quickOn()) teamLog('Team default skipped: the form was already in use');
    else if (CONFIG.DEFAULT_TEAM && defaults.session === formSession) {
      // The form is ready by now, so a Team field is there straight away or not at all (a short look, in
      // case Jira is still redrawing after a Work type change; not a long wait on forms without Team).
      const teamInput = await waitFor(() => {
        const d = createDialog();
        if (!d) return null;
        const byId = d.querySelector(CONFIG.TEAM_INPUT);
        if (byId) return byId;
        const w = fieldWrapper(d, 'Team');
        return w && w.querySelector('input[role="combobox"], input');
      }, 500, 100);
      if (teamInput && !teamInput.disabled) {
        // What the Team box shows, read from its own value (react-select-team-single-value), 6.3.
        const wanted = CONFIG.DEFAULT_TEAM;
        const teamBox = () => { const d = createDialog(); return (d && d.querySelector(CONFIG.TEAM_INPUT)) || teamInput; };
        const shownEl = () => valueBox(teamBox());
        const shownText = () => { const v = shownEl(); return v ? tidyText(v.textContent) : ''; };
        // A "Create a team" entry showing as Team's value is cleared with the box's own clear button.
        const clearCreateEntry = async () => {
          const v = shownEl();
          if (!v || !shownText() || !isCreateEntry(v)) return;
          const c = teamBox().closest('.fabric-user-picker__control, [class*="-control"]');
          const clear = c && c.querySelector('button[aria-label="clear" i], [class*="clear-indicator"]');
          if (!clear) return;
          for (const type of ['mousedown', 'mouseup', 'click']) clear.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
          await waitFor(() => !shownText(), 1500, 60);
        };
        // The search text left in the box when Team wasn't set (6.5): it looked like a value but wasn't one. Clearing it
        // re-opens the list, so the box loses the cursor straight after (the list closes; the Create a team button is
        // blocked while this runs). Only when you haven't started using the form.
        const clearSearchText = async () => {
          const b = teamBox();
          if (!b || !b.value || youStarted() || showsExactly(b, wanted)) return;
          const was = document.activeElement; // the cursor goes back there afterwards
          try {
            b.focus({ preventScroll: true });
            try { b.select(); } catch (_) { /* fine */ }
            let ok = false;
            try { ok = document.execCommand('delete', false) && !b.value; } catch (_) { /* set it below */ }
            if (!ok) setNativeValue(b, '');
            await sleep(80);
            b.blur();
            if (was && was !== b && was !== document.body && was.isConnected) was.focus({ preventScroll: true });
          } catch (_) { /* fine */ }
          teamLog('Team: the search text left in the box was cleared', { left: b.value.length });
        };
        recStep('Team default: start', { shows: showsExactly(teamBox(), wanted) ? 'wanted' : shownText() ? 'other' : 'empty', box: recEl(teamBox()), quickFill: quickOn() });
        if (showsExactly(teamBox(), wanted)) teamLog(`Team already shows “${wanted}”: left alone`);
        else if (shownText() && !isCreateEntry(shownEl())) teamLog('Team already has a team chosen: left alone');
        else {
          const before = document.activeElement;
          // While this runs (and 3 s after) the list's Create a team button can't be pressed, and a Create a team
          // window that opens anyway is closed (6.4).
          teamGuardRuns++;
          const teamWatch = setInterval(() => {
            if (!teamGuardOn()) clearInterval(teamWatch); else closeCreateTeamWindow().catch(() => { /* next check */ });
          }, 250);
          try {
            // Up to two tries; done only when the box shows exactly the wanted team. Otherwise a clear warning.
            // An empty Team list ("Create a team" card) stops a try at once, so it's searched once more, then left (6.4).
            let why = '', skipped = false;
            for (let tries = 0; tries < 2 && defaults.session === formSession; tries++) {
              if (tries) { teamLog(`Team: “${wanted}” didn’t take (${why || 'no change'}); trying once more`); await sleep(300); }
              // A Create a team window still open: wait until it's closed, then use the Team box as Jira redrew it (6.5).
              if (createTeamWindow()) {
                recStep('Team: waiting for the Create a team window to close');
                await closeCreateTeamWindow().catch(() => { /* the wait below still runs */ });
                await waitFor(() => !createTeamWindow(), 3000, 100);
                await sleep(150);
              }
              await clearCreateEntry();
              recStep(`Team: try ${tries + 1}`, { box: recEl(teamBox()), sameBox: teamBox() === teamInput });
              let r;
              teamNet.typing++; // a recommendations call with an unreadable body counts as Team only while this runs (6.6)
              try {
                r = await setJiraSelect(teamBox(), wanted, 'Team', CONFIG.TEAM_SEARCH || null, true, youStarted(), true);
              } catch (e) {
                r = e.message || 'error';
              } finally {
                teamNet.typing--;
              }
              recStep(`Team: try ${tries + 1} ended`, { result: r || 'set', showsWanted: showsExactly(teamBox(), wanted) });
              // You're using the form: stop. A skip on the first try only logs; a skip after a failed first try still warns.
              if (r === PICK_SKIPPED) { skipped = true; break; }
              why = r;
              if (showsExactly(teamBox(), wanted)) break;
            }
            if (skipped && !why) teamLog('Team default skipped: the form was already in use');
            else if (defaults.session === formSession && createDialog() && !showsExactly(teamBox(), wanted)) {
              await clearCreateEntry(); // never leave "Create a team" as the value
              await clearSearchText(); // nor search text that looks like a value (6.5)
              const msg = `Team wasn’t set to “${wanted}” (${why || 'it shows something else'}). Please pick it by hand.`;
              problems.push(msg);
              pageToast(`Call Handler: ${msg}`, 'warn');
            }
            // The cursor goes back where it was; if that was nowhere in particular, or one of the boxes the
            // defaults just filled in, it goes to Summary, as Jira normally does.
            if (!youStarted()) {
              const d = createDialog();
              // The form's header buttons count as nowhere in particular too (6.8): Jira's create form puts the cursor on
              // its Minimize button when it opens, and leaving it there meant Enter or Space minimized the form.
              const wasDefaultBox = !before || before === document.body || before === teamInput ||
                (before.matches && before.matches(`${CONFIG.SPACE_INPUT}, ${CONFIG.WORK_TYPE_INPUT}, button[data-testid*="modal-header"]`));
              const to = wasDefaultBox ? d && d.querySelector(SUMMARY) : before;
              if (to && to.isConnected) try { to.focus({ preventScroll: true }); } catch (_) { /* fine */ }
            }
          } finally {
            teamGuardRuns--; // first, so the guard always ends (3 s from now)
            teamGuardUntil = Math.max(teamGuardUntil, Date.now() + 3000);
            try {
              if (!youStarted()) closePickerList(teamBox()); // the Team list never stays open after the default
              await closeCreateTeamWindow();
            } catch (_) { /* the warning above still stands */ }
            recStep('Team default: end', { showsWanted: showsExactly(teamBox(), wanted), searchLeft: (teamBox().value || '').length });
          }
        }
      }
    }
    if (problems.length) console.warn('[Call_Handler] Defaults:', problems.join('; '));
    mine.finished = true;
    queueTick(); // e.g. show a form that was held until it was ready
  }

  // Resolves once Jira has built the form and the call handler has set it up (used by store calls).
  async function whenFormReady(dialog) {
    await waitFor(() => {
      if (!dialog.isConnected) return true;
      if (!formSettled(dialog) || pluginBusyNow()) return false; // a store call also waits for a busy plugin
      return !isEnabled() || (formOpen && defaults.session === formSession && defaults.core);
    }, 15000, 100);
    await sleep(100);
  }
  // All the defaults done (Team too), e.g. before a store call puts the cursor in the notes. Up to 30 s: a Team
  // that won't take gets two tries (about 20 s at worst, 6.3), and the notes mustn't take the cursor mid-try.
  const whenDefaultsDone = () => waitFor(() => !isEnabled() || (defaults.session === formSession && defaults.finished), 30000, 100);

  // The visible form card. Jira's dialog element can be a full-screen wrapper around the card; the
  // panel and the extra width go on the card itself.
  function formCard(dialog) {
    const sum = dialog.querySelector('input[name="summary"], #summary-field');
    if (!sum) return dialog;
    const limit = window.innerWidth * 0.97;
    let card = null;
    for (let e = sum.parentElement; e && e !== dialog.parentElement; e = e.parentElement) {
      if (e.getBoundingClientRect().width < limit) card = e;
      else break;
    }
    // Prefer the dialog when it's the card; otherwise the widest element inside it that still fits.
    return card || dialog;
  }

  const cards = new WeakMap(); // dialog -> card (decided once, so the panel doesn't jump around)
  const cardFor = (dialog) => {
    let c = cards.get(dialog);
    if (!c || !c.isConnected || !(dialog.contains(c) || c.contains(dialog))) {
      // 6.12: the card this copy already widened stays the card when the same form is found through another of
      // Jira's elements (an outer or inner dialog): a second card in the same form added the panel's width twice.
      c = [...wideCards].find((x) => x.isConnected && (dialog.contains(x) || x.contains(dialog))) || formCard(dialog);
      cards.set(dialog, c);
    }
    return c;
  };

  // ----- The form's layout changing (6.8): full screen ↔ normal ↔ minimized, or a smaller browser window -----
  // The card and the extra width were measured once, when the form opened. Jira's create form can be minimized
  // (clicking off it) or taken out of full screen while it stays open, and the old measurements then forced a
  // full-screen width onto a smaller form. So the layout is remembered (window size plus the classes and testids
  // of the dialog and the 3 wrappers above it, which Jira's styles change with the layout; never our own bk-ch-
  // classes or inline sizes), and when it has changed and held still for a moment the panel is fitted again.
  const fitKeys = new WeakMap(); // dialog -> layout when the panel was fitted
  let fitWait = null;            // { dialog, key, since }: a new layout, waiting to hold still
  const summaryShowing = (dialog) => [...dialog.querySelectorAll(SUMMARY)].some((s) => s.getClientRects().length > 0);
  const refits = new WeakMap(); // dialog -> { n, since }: at most 3 fits again in 10 s (a layout that flips back and forth)
  const fitAt = new WeakMap();  // dialog -> when the panel's width was last put on (6.12)
  const unwidenOurs = () => { for (const c of [...wideCards]) unwiden(c); };
  // Which parts of two layout keys differ (recorder): 0 width, 1 height, 2 Summary showing, then class / testid pairs.
  const keyDiff = (a, b) => { const x = String(a || '').split('|'), y = String(b || '').split('|');
    return x.map((v, i) => (v === y[i] ? -1 : i)).filter((i) => i >= 0).join(','); };
  function layoutKey(dialog) {
    const parts = [window.innerWidth, window.innerHeight, summaryShowing(dialog)];
    for (let e = dialog, i = 0; e && e !== document.body && i < 4; e = e.parentElement, i++) {
      const cls = String(e.getAttribute('class') || '').split(/\s+/).filter((c) => c && !c.startsWith('bk-ch')).join('.');
      parts.push(cls, e.getAttribute('data-testid') || '');
    }
    return parts.join('|');
  }
  // Undoes the fitting when the layout changed (the attach below fits it again). True when it was undone.
  function refitIfMoved(dialog) {
    const key = layoutKey(dialog);
    if (!fitKeys.has(dialog)) return false; // not fitted yet
    if (key === fitKeys.get(dialog)) { if (fitWait && fitWait.dialog === dialog) fitWait = null; return false; }
    if (!fitWait || fitWait.dialog !== dialog || fitWait.key !== key) {
      fitWait = { dialog, key, since: Date.now() };
      setTimeout(queueTick, 350);
      return false;
    }
    if (Date.now() - fitWait.since < 300) { setTimeout(queueTick, 350); return false; } // still moving (animation)
    const changedAt = fitWait.since, oldKey = fitKeys.get(dialog);
    fitWait = null;
    // 6.12: with a case open on the side, Jira answering the panel's width isn't a new layout: same window size,
    // Summary showing as before, only Jira's classes / testids changed, starting within 1.5 s of the fit. The smaller
    // form has little room next to the case, so Jira re-places it when it gets wider. 6.11 then fitted again from the
    // re-placed size, Jira re-placed it again, and the form jumped back and forth (3 times, then again 10 s later).
    // Now the fit is kept and this layout becomes its own. Without a case open nothing changes here.
    if (caseOpen() && key.split('|').slice(0, 3).join('|') === String(oldKey).split('|').slice(0, 3).join('|') &&
        changedAt - (fitAt.get(dialog) || 0) < 1500) {
      fitKeys.set(dialog, key);
      recStep('Form layout changed in answer to the panel’s width: panel kept as it is', { changed: keyDiff(oldKey, key), caseOpen: caseOpen(), dialog: recEl(dialog) });
      return false;
    }
    const rf = refits.get(dialog) || { n: 0, since: Date.now() };
    if (Date.now() - rf.since > 10000) { rf.n = 0; rf.since = Date.now(); }
    if (++rf.n > 3) { // Jira keeps changing it (maybe in answer to our width): keep the fit we have
      refits.set(dialog, rf);
      fitKeys.set(dialog, key);
      if (rf.n === 4) recStep('Form layout keeps changing: panel left as it is', { dialog: recEl(dialog) });
      return false;
    }
    refits.set(dialog, rf);
    unwidenOurs(); // 6.12: every card this copy widened (one at a time), not only this dialog's
    cards.delete(dialog);
    fitKeys.delete(dialog);
    recStep('Form layout changed: panel fitted again', { summaryShows: summaryShowing(dialog), changed: keyDiff(oldKey, key), caseOpen: caseOpen(), dialog: recEl(dialog) });
    return true;
  }
  // The form is open but Jira shows it minimized (Summary not showing): our extra width comes off, so Jira's small
  // window keeps its own size. The panel stays where it is, with its state, and is fitted again when the form is back.
  // The panel is hidden meanwhile: without the card's extra width it has no place of its own (ship-check).
  const minSince = new WeakMap(); // dialog -> when Summary was first seen not showing
  function shrinkForMinimized(dialog) {
    const p = document.getElementById(PANEL_ID);
    if (p) p.style.setProperty('display', 'none', 'important');
    // An open Reporter search box closes too (6.9): Reporter isn't showing, and the box would float over Jira's small window.
    const rb = dialog.querySelector('#bk-ch-rep-input'), rs = rb && repBoxes.get(rb);
    if (rs && rs.close && !rb.hidden) rs.close();
    removeLoadingBox();
    if (cards.get(dialog) || wideCards.size) { unwidenOurs(); cards.delete(dialog); recStep('Form minimized: panel width taken off', { dialog: recEl(dialog) }); }
    fitKeys.delete(dialog);
    if (fitWait && fitWait.dialog === dialog) fitWait = null;
  }
  // Summary not showing for a moment (300 ms, so a quick redraw doesn't count) = minimized. True while minimized.
  function minimizedNow(dialog) {
    if (summaryShowing(dialog)) {
      minSince.delete(dialog);
      const p = document.getElementById(PANEL_ID);
      if (p && p.style.getPropertyValue('display') === 'none') p.style.removeProperty('display'); // back from minimized
      return false;
    }
    if (!minSince.has(dialog)) minSince.set(dialog, Date.now());
    if (Date.now() - minSince.get(dialog) < 300) { setTimeout(queueTick, 350); return true; } // wait: leave things as they are
    shrinkForMinimized(dialog);
    // Looked at again every 0.5 s while minimized: Jira can bring the form back by changing only its styles, which
    // the page watcher (added and removed elements) doesn't see, and the panel would stay hidden (mock S6).
    setTimeout(queueTick, 500);
    return true;
  }

  // ----- A form Jira took off the page and put back (6.8) -----
  const sameText = (a, b) => String(a || '').replace(/\s+/g, ' ').trim().toLowerCase() === String(b || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const reporterShown = (dialog) => { const v = reporterValue(dialog); return v ? v.textContent.trim() : ''; };
  // A form you cancel or discard is closed on purpose: its panel is never kept (ship-check).
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return; // your own clicks only (the script's own Cancel clicks, e.g. a Create a team window, don't count)
    const b = e.target && e.target.closest && e.target.closest('button');
    const t = b ? (b.textContent || '').trim() : '';
    const form = b && createDialog();
    // Cancel on the create form itself, or Discard (on the form or Jira's "discard changes?" question).
    if ((form && form.contains(b) && /^cancel\b/i.test(t)) ||
        (b && /^discard\b/i.test(t) && b.closest('[role="dialog"], [aria-modal="true"], [role="alertdialog"]'))) {
      parked = null;
      lastCreatedAt = Date.now(); // same rule as after a created case: the form closing now isn't kept
    }
  }, true);
  // The panel's form is gone from the page: keep the panel if its person is what Reporter showed, then let go of it.
  function parkPanel() {
    const sel = state.selected;
    parked = ui && sel && seenReporter && sameText(sel.label, seenReporter) && Date.now() - lastCreatedAt > 15000
      ? { ui, selected: sel, attrs: state.attrs, reporter: seenReporter, at: Date.now() } : null;
    recStep('Create form gone from the page (minimized, redrawn or closed)', { panelKept: !!parked });
    seenReporter = '';
    ui = null;
    state.selected = null;
    state.attrs = [];
  }
  // The kept panel, when this form's Reporter shows that same person (so it's the same case, not a new one).
  function takeParked(dialog) {
    const p = parked;
    parked = null;
    if (!p || Date.now() - p.at > 10 * 60000) return null;
    const ok = sameText(reporterShown(dialog), p.reporter);
    recStep('Create form back', { panelCarriedOver: ok });
    return ok ? p : null;
  }

  // Jira builds the create form in stages the first time it opens (it downloads the form, then fills in
  // Space, Work type and the fields). Changing the form while that's happening can break it, so the
  // script waits until the form has been still for a moment, with nothing loading, before touching it.
  let lastFormChange = 0;
  const firstSeen = new WeakMap();
  const settledForms = new WeakSet();
  const SETTLE_MS = 500, SETTLE_MAX_MS = 5000, PLUGIN_BUSY_MAX_MS = 10000;
  const pluginBusyNow = () => document.documentElement.hasAttribute('data-chs-busy');
  const BUSY = '[role="progressbar"], [aria-busy="true"], [data-testid*="spinner"], [data-testid*="skeleton"], [class*="skeleton" i]';

  function formSettled(dialog) {
    if (settledForms.has(dialog)) return true;
    if (!firstSeen.has(dialog)) firstSeen.set(dialog, Date.now());
    const waited = Date.now() - firstSeen.get(dialog);
    const quiet = Date.now() - lastFormChange >= SETTLE_MS;
    // A plugin changing the form (e.g. setting its fields) marks <html data-chs-busy> while it works.
    const pluginBusy = pluginBusyNow();
    const busy = !!dialog.querySelector(BUSY) || pluginBusy;
    if ((quiet && !busy) || waited > (pluginBusy ? PLUGIN_BUSY_MAX_MS : SETTLE_MAX_MS)) {
      settledForms.add(dialog);
      return true;
    }
    setTimeout(queueTick, SETTLE_MS); // check again once it's had time to finish
    return false;
  }

  // The loading box: shown in the panel's place (same size, attached the same way) as soon as the create form
  // appears, while Jira is still building it; the panel takes its place, exactly, once it's ready.
  const LOADING_ID = `${ID}-loading`;
  function showLoadingBox(dialog) {
    if (document.getElementById(PANEL_ID)) return; // the panel's already there
    const card = cardFor(dialog);
    let box = document.getElementById(LOADING_ID);
    if (box && box.parentElement === card) return; // already in place
    injectStyles();
    if (!box) {
      box = document.createElement('div');
      box.id = LOADING_ID;
      box.setAttribute('role', 'status');
      box.setAttribute('aria-label', 'Call handler loading');
      box.innerHTML = '<span class="bk-ch-spin" aria-hidden="true"></span>';
    }
    card.appendChild(box);
    widen(card);
  }
  const removeLoadingBox = () => { const b = document.getElementById(LOADING_ID); if (b) b.remove(); };

  function attach() {
    const dialog = createDialog();
    const existing = document.getElementById(PANEL_ID);
    // Nothing is left to lock once the form has been gone for a second (Jira redraws it for a moment mid-fill). 6.10
    if (dialog) fillGoneAt = 0;
    else if (fillLocks.size) {
      if (!fillGoneAt) { fillGoneAt = Date.now(); setTimeout(queueTick, 1200); }
      else if (Date.now() - fillGoneAt > 1000) { fillGoneAt = 0; releaseFillLocks('the create form is gone'); }
    }

    if (!isEnabled()) {
      if (!dialog) formOpen = false;
      removeLoadingBox();
      unorganizeFields();
      if (existing) {
        const d = existing.parentElement;
        existing.remove();
        if (d) unwiden(d);
        ui = null;
      }
      return;
    }
    if (!dialog) {
      formOpen = false;
      if (ui && !ui.panel.isConnected) parkPanel(); // kept for the same form coming back (6.8)
      setMoreOpen(false); // next form starts with "More fields" closed
      return;
    }
    if (!formOpen) { // a new opening of the create form
      formOpen = true; formSession++; formOpenedAt = Date.now();
      if (otherCopy) warnOtherCopy(); // 6.12: two copies of the Call Handler both fit this form
    }
    if (!formSettled(dialog)) { showLoadingBox(dialog); return; } // Jira is still building the form: the loading box meanwhile
    // Minimized (6.8): nothing is measured or widened on Jira's small window; the panel waits, with its state.
    if (minimizedNow(dialog)) return;
    organizeFields(dialog);
    tidyForm(dialog);
    refitIfMoved(dialog); // the layout changed (full screen, minimized, window size): measured again below (6.8)
    const card = cardFor(dialog);
    if (existing && existing.parentElement === card) { // already in place
      removeLoadingBox();
      if (!widened.has(card)) { // after a layout change (6.8); only a card this copy really widened counts as fitted (6.12)
        widen(card);
        if (widened.has(card)) { fitKeys.set(dialog, layoutKey(dialog)); fitAt.set(dialog, Date.now()); }
      }
      if (!fitKeys.has(dialog)) fitKeys.set(dialog, layoutKey(dialog));
      hookReporter(dialog);
      watchReporter(dialog);
      seenReporter = reporterShown(dialog);
      updateStoreSection();
      return;
    }

    injectStyles();
    if (existing) {
      card.appendChild(existing); // Jira redrew the form: move the panel back, keeping its state
    } else {
      // A panel whose form Jira took off the page and put straight back (no update in between), 6.8.
      if (ui && !ui.panel.isConnected) parkPanel();
      // Jira may not show Reporter yet on a form it just put back: up to 3 s more for it (the loading box meanwhile).
      if (parked && !reporterShown(dialog) && Date.now() - parked.at < 3000) { showLoadingBox(dialog); setTimeout(queueTick, 200); return; }
      const back = takeParked(dialog);
      if (back) {
        ui = back.ui; // the same case back: its panel (profile, site, previous cases) as it was
        state.selected = back.selected;
        state.attrs = back.attrs;
        lastReporter.set(dialog, back.reporter);
        lastStoreView = '';
        ui.panel.style.removeProperty('display');
        // Not a new case: Space, Work type and Team are left as they are, not set to the defaults again (ship-check).
        defaults = { session: formSession, core: true, finished: true };
      } else {
        startNoteMode(); // a new case: the note box starts on Internal again (6.10)
        state.selected = null;
        state.attrs = [];
        ui = buildPanel();
        lastStoreView = '';
        conceptsShown = { n: null, list: [] };
      }
      card.appendChild(ui.panel);
    }
    widen(card);
    fitKeys.set(dialog, layoutKey(dialog));
    fitAt.set(dialog, Date.now());
    seenReporter = reporterShown(dialog);
    removeLoadingBox(); // the panel takes its place
    applyDefaults(dialog);
    hookReporter(dialog);
  }


  // ---------- Reply to customer ----------
  const REPLY_ID = 'tm-jira-reply'; // the box's ID, shared with plugins that also use it
  const PLUGIN_REPLY_MARK = 'tm-jira-create-close'; // a plugin's Create & Close button: that plugin sends the reply
  const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;
  const replySent = new Set();
  let replyArmed = '';   // reply text waiting for the case to be created
  let noteArmed = '';    // internal note text waiting for the case to be created
  let imagesArmed = [], imagesPublic = false; // images waiting, and whether they go with the reply
  const anyArmed = () => !!(replyArmed || noteArmed || imagesArmed.length);
  let replyTimer = null;

  // A plugin is sending the Reply to customer itself (so the Call Handler doesn't).
  const replySentByPlugin = () => document.documentElement.hasAttribute('data-chs-sends-reply') || !!document.getElementById(PLUGIN_REPLY_MARK);

  function getReplyText() {
    const ta = document.querySelector(`#${REPLY_ID} textarea:not(.bk-n-text)`);
    return ta ? ta.value.trim() : '';
  }

  function clearReplyBox() {
    const ta = document.querySelector(`#${REPLY_ID} textarea:not(.bk-n-text)`);
    if (ta) ta.value = '';
  }

  // Is this the Create button at the bottom of the create form (not the one in the top bar)?
  function isFormCreateButton(btn) {
    if (!btn || btn.closest(CONFIG.CREATE_BUTTON) || (btn.id || '').startsWith('tm-jira-')) return false;
    const dialog = createDialog();
    if (!dialog || !dialog.contains(btn)) return false;
    return btn.matches('[data-testid="issue-create.common.ui.footer.create-button"], #create-issue-submit') ||
      btn.textContent.trim() === 'Create';
  }

  // The Description field's outermost wrapper: climb from its label until the element holds
  // the editor, then keep climbing while it holds no other field's label.
  function findDescriptionField(modal) {
    const want = (e) => labelName(e) === 'description';
    const label =
      [...modal.querySelectorAll('label')].find(want) ||
      [...modal.querySelectorAll('legend, span, div')].find((e) => want(e) && !e.querySelector('label, legend, span, div'));
    if (!label) return null;
    const isEditor = (el) => el.querySelector('.ProseMirror, [contenteditable="true"], textarea');
    const otherLabel = (el) =>
      [...el.querySelectorAll('label')].some((l) => l !== label && !l.contains(label) && l.textContent.trim());
    let el = label;
    while (el.parentElement && el.parentElement !== modal && !isEditor(el)) el = el.parentElement;
    if (!isEditor(el) || otherLabel(el)) return null;
    while (el.parentElement && el.parentElement !== modal && !otherLabel(el.parentElement)) el = el.parentElement;
    return el;
  }

  function buildReplyBox() {
    const wrap = document.createElement('div');
    wrap.id = REPLY_ID;
    Object.assign(wrap.style, { margin: '16px 0 8px', display: 'flex', flexDirection: 'column', gap: '4px' });

    const label = document.createElement('label');
    label.textContent = CONFIG.REPLY_LABEL;
    label.htmlFor = REPLY_ID + '-text';
    Object.assign(label.style, {
      font: '600 12px -apple-system, Segoe UI, Roboto, sans-serif',
      color: 'var(--ds-text-subtle, #44546f)',
    });

    const ta = document.createElement('textarea');
    ta.id = REPLY_ID + '-text';
    ta.rows = 4;
    ta.placeholder = 'Sent to the customer as a public comment when the case is created. Leave empty for no reply.';
    Object.assign(ta.style, {
      width: '100%', boxSizing: 'border-box', resize: 'vertical', padding: '8px',
      font: '14px -apple-system, Segoe UI, Roboto, sans-serif',
      color: 'var(--ds-text, #172b4d)',
      background: 'var(--ds-background-input, #fff)',
      border: '1px solid var(--ds-border-input, #8590a2)',
      borderRadius: '3px',
    });
    // Keep Jira's keyboard shortcuts from firing while typing here (Esc still closes the pop-up).
    ta.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });

    const hint = document.createElement('div');
    hint.textContent = 'Customer-visible: sent when the case is created.';
    Object.assign(hint.style, {
      font: '11px -apple-system, Segoe UI, Roboto, sans-serif',
      color: 'var(--ds-text-subtlest, #626f86)',
    });

    wrap.append(label, ta, hint);
    return wrap;
  }

  function injectReplyBox() {
    try {
      if (!CONFIG.REPLY_FIELD) return;
      const existingBox = document.getElementById(REPLY_ID);
      if (existingBox && existingBox.isConnected && existingBox.previousElementSibling &&
          existingBox.previousElementSibling.querySelector('.ProseMirror, [contenteditable="true"], textarea')) return;
      const modal = createDialog();
      if (!modal || !formSettled(modal)) return;
      const field = findDescriptionField(modal);
      if (!field) return;
      const existing = document.getElementById(REPLY_ID);
      if (existing && existing.previousElementSibling === field) return; // already in place
      // Jira can redraw the form; move the box back under Description, keeping what was typed.
      const box = existing || buildReplyBox();
      field.parentElement.insertBefore(box, field.nextSibling);
    } catch (_) { /* try again next tick */ }
  }

  // ----- Internal / Reply to customer / Both (6.10): one box, three buttons -----
  // The buttons and the internal note box live inside the Reply to customer box (whichever script made it).
  // data-mode on the box is 'internal', 'public' or 'both'. Only the box(es) for the current mode hold text, so a
  // reply is never sent in Internal mode and a note never in Reply mode. Both = the note first, then the reply.
  const noteMode = (box) => { const m = box && box.getAttribute('data-mode'); return m === 'internal' || m === 'both' ? m : 'public'; };
  const isInternal = (box) => !!box && noteMode(box) === 'internal';
  const sendsNote = (box) => !!box && noteMode(box) !== 'public';   // Internal or Both
  const sendsReply = (box) => !!box && noteMode(box) !== 'internal'; // Reply to customer or Both
  const defaultNoteMode = () => (CONFIG.INTERNAL_NOTE_DEFAULT ? 'internal' : 'public');

  // Marks the chosen button (aria-checked) to match the box's data-mode.
  function syncNoteButtons(box) {
    const m = noteMode(box);
    box.querySelectorAll('.bk-n-opt').forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute('data-val') === m)));
  }

  function setNoteMode(box, mode) {
    const pub = box.querySelector('textarea:not(.bk-n-text)');
    const note = box.querySelector('textarea.bk-n-text');
    if (!pub || !note || !box.querySelector('.bk-n-opt')) return;
    if (mode !== 'public' && mode !== 'both') mode = 'internal';
    if (mode === noteMode(box)) return;
    // Carry what's been typed over to the box being switched to (Both keeps each where it is).
    if (mode === 'internal') { if (pub.value) { note.value = note.value ? `${note.value}\n${pub.value}` : pub.value; pub.value = ''; } }
    else if (mode === 'public') { if (note.value) { pub.value = pub.value ? `${pub.value}\n${note.value}` : note.value; note.value = ''; } }
    box.setAttribute('data-mode', mode);
    syncNoteButtons(box);
    (mode === 'internal' ? note : pub).focus();
  }

  // ----- Images dropped or pasted onto the Internal note / Reply to customer box -----
  // They're kept here until Create, shown as thumbnails under the box, and go with whichever mode is on
  // when the case is created (internal note or reply to the customer).
  let images = []; // { file, url, name }

  function renderImages() {
    const list = document.querySelector(`#${REPLY_ID} .bk-att-list`);
    if (!list) return;
    list.innerHTML = '';
    images.forEach((im, i) => {
      const li = document.createElement('li');
      li.className = 'bk-att-item';
      const img = document.createElement('img');
      img.src = im.url;
      img.alt = im.name;
      const name = document.createElement('span');
      name.className = 'bk-att-name';
      name.textContent = im.name;
      name.title = im.name;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'bk-att-x';
      x.textContent = '×';
      x.setAttribute('aria-label', `Remove ${im.name}`);
      x.addEventListener('click', () => {
        URL.revokeObjectURL(images[i].url);
        images.splice(i, 1);
        renderImages();
      });
      li.append(img, name, x);
      list.appendChild(li);
    });
  }

  function addImages(fileList) {
    const cfg = CONFIG.REPLY_IMAGES;
    const skipped = [];
    let n = 0;
    for (const f of [...(fileList || [])]) {
      if (!/^image\//.test(f.type)) { skipped.push(`${f.name || 'a file'} (not an image)`); continue; }
      if (f.size > cfg.maxMB * 1024 * 1024) { skipped.push(`${f.name} (over ${cfg.maxMB} MB)`); continue; }
      if (images.length >= cfg.maxCount) { skipped.push(`${f.name} (${cfg.maxCount} images at most)`); continue; }
      // Pasted screenshots arrive as "image.png": give them a clearer, unique name.
      const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '');
      const name = !f.name || /^image\.\w+$/i.test(f.name)
        ? `screenshot-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}-${images.length + 1}.${ext}`
        : f.name;
      images.push({ file: f, url: URL.createObjectURL(f), name });
      n++;
    }
    if (n) renderImages();
    if (skipped.length) pageToast(`Not added: ${skipped.join(', ')}.`, 'warn', 7000);
  }

  function clearImages() {
    images.forEach((im) => URL.revokeObjectURL(im.url));
    images = [];
    renderImages();
  }

  // Drop and paste on the whole box (both modes). Jira's own drop zone for the form never sees these.
  function wireImageDrop(box) {
    if (!CONFIG.REPLY_IMAGES.enabled) return;
    const hasFiles = (e) => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    const tray = document.createElement('div');
    tray.className = 'bk-att';
    tray.innerHTML = '<div class="bk-att-hint">📎 Drop or paste images here. They’re attached to the case with the note or reply.</div><ul class="bk-att-list" aria-label="Images to attach"></ul>';
    box.appendChild(tray);
    let depth = 0;
    box.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); depth++; box.classList.add('bk-drop'); });
    box.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; });
    box.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; e.stopPropagation(); if (--depth <= 0) { depth = 0; box.classList.remove('bk-drop'); } });
    box.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation(); // keep Jira's own attachment drop zone out of it
      depth = 0;
      box.classList.remove('bk-drop');
      addImages(e.dataTransfer.files);
    });
    box.addEventListener('paste', (e) => {
      const files = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type));
      if (!files.length) return;
      if (!e.clipboardData.getData('text/plain')) e.preventDefault(); // a pasted screenshot: don't paste anything else
      e.stopPropagation();
      addImages(files);
    });
  }

  function placeNoteBox() {
    if (!CONFIG.INTERNAL_NOTE) return;
    const box = document.getElementById(REPLY_ID);
    if (!box || !box.isConnected || box.querySelector('.bk-n-row')) return; // missing, or already set up
    injectStyles();
    if (!box.hasAttribute('data-mode')) box.setAttribute('data-mode', defaultNoteMode());

    const row = document.createElement('div');
    row.className = 'bk-n-row';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', 'Who sees this');
    for (const val of ['internal', 'public', 'both']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bk-n-opt';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-val', val);
      b.textContent = CONFIG.NOTE_MODE_LABELS[val];
      b.addEventListener('click', () => setNoteMode(box, val));
      row.appendChild(b);
    }

    const body = document.createElement('div');
    body.className = 'bk-n-body';
    body.innerHTML = `
      <label for="${REPLY_ID}-note">Internal note</label>
      <textarea id="${REPLY_ID}-note" class="bk-n-text" rows="4"
        placeholder="Only your team sees this. Added to the case as an internal note when it’s created."></textarea>
      <div class="bk-n-hint">Internal: not visible to the customer.</div>`;
    // Keep Jira's keyboard shortcuts from firing while typing here (Esc still closes the pop-up).
    body.querySelector('textarea').addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });

    box.prepend(row);
    syncNoteButtons(box);
    box.appendChild(body); // after the public textarea, so `#tm-jira-reply textarea` is still the reply
    clearImages();         // a new form starts with no images
    wireImageDrop(box);
  }

  // The note text, only while the box is in Internal or Both mode.
  function getNoteText() {
    const box = document.getElementById(REPLY_ID);
    if (!sendsNote(box)) return '';
    const ta = box.querySelector('textarea.bk-n-text');
    return ta ? ta.value.trim() : '';
  }

  // A new case is starting: the buttons go back to the default (Internal) unless something is already typed or
  // dropped in the box (the same form coming back, e.g. after minimize). 6.10.
  function startNoteMode() {
    const box = document.getElementById(REPLY_ID);
    if (!box || !box.querySelector('.bk-n-opt')) return;
    const typed = [...box.querySelectorAll('textarea')].some((t) => t.value.trim()) || images.length;
    if (typed) return;
    box.setAttribute('data-mode', defaultNoteMode());
    syncNoteButtons(box);
  }

  function resetNoteBox() {
    const box = document.getElementById(REPLY_ID);
    if (!box) return;
    const ta = box.querySelector('textarea.bk-n-text');
    if (ta) ta.value = '';
    box.setAttribute('data-mode', defaultNoteMode());
    syncNoteButtons(box);
  }

  // Internal (agents-only) comment through Service Management; falls back to a regular Jira comment
  // marked internal if the case isn't a Service Management request.
  async function postNote(key, text) {
    try {
      await replyRequest(`/rest/servicedeskapi/request/${key}/comment`, { body: text, public: false });
    } catch (err) {
      if (err.status !== 404 && err.status !== 400) throw err;
      await replyRequest(`/rest/api/2/issue/${key}/comment`, {
        body: text,
        properties: [{ key: 'sd.public.comment', value: { internal: true } }],
      });
    }
  }

  // A comment, internal or public, with any images attached to it.
  async function postComment(key, text, isPublic, imgs) {
    if (!imgs.length) return isPublic ? postReply(key, text) : postNote(key, text);
    try {
      await postWithServiceDeskAttachments(key, text, isPublic, imgs);
    } catch (err) {
      if (err.status !== 404 && err.status !== 400 && !err.notServiceDesk) throw err;
      await postWithJiraAttachments(key, text, isPublic, imgs); // not a Service Management request
    }
  }

  const uploadHeaders = { Accept: 'application/json', 'X-Atlassian-Token': 'no-check', 'X-ExperimentalApi': 'opt-in' };
  async function uploadForm(url, imgs) {
    const fd = new FormData();
    for (const im of imgs) fd.append('file', im.file, im.name);
    const res = await apiFetch(url, { method: 'POST', credentials: 'same-origin', headers: uploadHeaders, body: fd },
      { timeout: 60000, retries: 0 });
    if (!res.ok) { const e = new Error(`couldn’t upload the images (${res.status})`); e.status = res.status; throw e; }
    return res.json();
  }

  // Service Management: upload the images, then add them to the case as one comment (public or internal).
  async function postWithServiceDeskAttachments(key, text, isPublic, imgs) {
    const r = await apiFetch(`/rest/servicedeskapi/request/${encodeURIComponent(key)}`, { credentials: 'same-origin', headers: uploadHeaders });
    if (!r.ok) { const e = new Error(`not a Service Management request (${r.status})`); e.notServiceDesk = true; throw e; }
    const { serviceDeskId } = await r.json();
    const up = await uploadForm(`/rest/servicedeskapi/servicedesk/${encodeURIComponent(serviceDeskId)}/attachTemporaryFile`, imgs);
    const ids = (up.temporaryAttachments || []).map((t) => t.temporaryAttachmentId).filter(Boolean);
    if (!ids.length) throw new Error('the images weren’t accepted');
    const body = { temporaryAttachmentIds: ids, public: !!isPublic };
    if (text) body.additionalComment = { body: text };
    await replyRequest(`/rest/servicedeskapi/request/${encodeURIComponent(key)}/attachment`, body);
  }

  // Plain Jira: attach the images to the case, then comment showing them.
  async function postWithJiraAttachments(key, text, isPublic, imgs) {
    const up = await uploadForm(`/rest/api/3/issue/${encodeURIComponent(key)}/attachments`, imgs);
    const names = (Array.isArray(up) ? up : []).map((a) => a.filename).filter(Boolean);
    const shown = names.map((n) => `!${n}|thumbnail!`).join(' ');
    const body = { body: [text, shown].filter(Boolean).join('\n\n') || ' ' };
    if (!isPublic) body.properties = [{ key: 'sd.public.comment', value: { internal: true } }];
    await replyRequest(`/rest/api/2/issue/${encodeURIComponent(key)}/comment`, body);
  }

  // ----- Sending the reply once the case exists -----
  async function replyRequest(url, body) {
    const res = await apiFetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify(body),
    }, { timeout: 30000, retries: 0 });
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = (j.errorMessages || []).join('; ') || JSON.stringify(j.errors || j);
      } catch (_) { /* no details */ }
      const e = new Error(`HTTP ${res.status} ${detail}`.trim());
      e.status = res.status;
      throw e;
    }
  }

  // Public (customer-visible) comment through Service Management; falls back to a regular
  // comment if the case isn't a Service Management request.
  async function postReply(key, text) {
    try {
      await replyRequest(`/rest/servicedeskapi/request/${key}/comment`, { body: text, public: true });
    } catch (err) {
      if (err.status !== 404 && err.status !== 400) throw err;
      await replyRequest(`/rest/api/2/issue/${key}/comment`, { body: text });
    }
  }

  async function sendReply(key, text, post = postReply, what = 'reply') {
    let lastErr;
    for (let i = 0; i <= CONFIG.REPLY_RETRIES; i++) {
      try {
        await post(key, text);
        return '';
      } catch (err) {
        lastErr = err;
        // Jira didn't answer in time: the comment may have gone through, so don't risk posting it twice.
        if (err.timeout) break;
        if (i < CONFIG.REPLY_RETRIES) await sleep(1000); // the new case may not be ready yet
      }
    }
    if (lastErr && lastErr.timeout) {
      return `${what} may not have been sent (Jira took too long). Check the case before sending it again. Your text:\n${text}`;
    }
    // The full text stays in the on-screen message so nothing is lost; the console only gets a short preview.
    const preview = text.length > 40 ? `${text.slice(0, 40)}…` : text;
    console.warn(`[Call_Handler] The ${what} for ${key} was not sent (${lastErr.message}). Starts: "${preview}"`);
    return `${what} NOT sent (${lastErr.message}). Your text:\n${text}`;
  }

  function armReply(reply, note, imgs = [], imgsPublic = false) {
    replyArmed = reply;
    noteArmed = note;
    imagesArmed = imgs;
    imagesPublic = imgsPublic;
    clearTimeout(replyTimer);
    replyTimer = setTimeout(() => { replyArmed = ''; noteArmed = ''; imagesArmed = []; }, 25000);
  }

  async function handleCreated(key) {
    startNoteMode(); // an empty box goes back to Internal for the next case ("Create another"), 6.10
    parked = null; // a case was made: its panel never comes back on the next form (6.8)
    lastCreatedAt = Date.now(); // and the form closing after it isn't kept either
    const text = replyArmed, noteText = noteArmed, imgs = imagesArmed, imgsPublic = imagesPublic;
    if ((!text && !noteText && !imgs.length) || replySent.has(key)) return;
    replySent.add(key);
    if (replySent.size > 100) replySent.delete(replySent.values().next().value); // only recent ones matter
    replyArmed = '';
    noteArmed = '';
    imagesArmed = [];
    clearTimeout(replyTimer);
    if (text) clearReplyBox(); // matters when Jira's "Create another" keeps the pop-up open
    resetNoteBox(); // back to the default mode for the next call
    clearImages();
    // Images go with whichever was on when Create was clicked: the internal note or the customer reply.
    const noteImgs = imgsPublic ? [] : imgs, replyImgs = imgsPublic ? imgs : [];
    const withImgs = (n) => (n ? ` with ${n} image${n === 1 ? '' : 's'}` : '');
    // Internal note first, then the customer reply (the case may be closed right after by Create & Close).
    const problems = [], sent = [];
    if (noteText || noteImgs.length) {
      const p = await sendReply(key, noteText, (k, t) => postComment(k, t, false, noteImgs), 'internal note');
      if (p) problems.push(p); else sent.push(`internal note added${withImgs(noteImgs.length)}`);
    }
    if (text || replyImgs.length) {
      // (When a plugin sends the reply text itself, the images go on their own.)
      const p = await sendReply(key, text, (k, t) => postComment(k, t, true, replyImgs), text ? 'reply' : 'images');
      if (p) problems.push(p); else sent.push(text ? `reply sent to the customer${withImgs(replyImgs.length)}` : `${replyImgs.length} image${replyImgs.length === 1 ? '' : 's'} sent to the customer`);
    }
    if (problems.length) pageToast(`${key} was created, but ${problems.join('\n')}`, false, 30000);
    else pageToast(`${key} created: ${sent.join(' and ')}.`, true, 6000);
  }

  function extractKey(j) {
    if (!j || typeof j !== 'object') return null;
    const candidates = [
      j.key,
      j.issueKey,
      j.issue && j.issue.key,
      j.data && j.data.createIssue && j.data.createIssue.issue && j.data.createIssue.issue.key,
    ];
    return candidates.find((k) => typeof k === 'string' && ISSUE_KEY_RE.test(k)) || null;
  }

  function isCreateRequest(method, url) {
    try {
      const u = new URL(url, location.href);
      return String(method).toUpperCase() === 'POST' && /issue|request/i.test(u.pathname) && !/\/comment/.test(u.pathname);
    } catch (_) {
      return false;
    }
  }

  // Watch Jira's create request (fetch and XHR) for the new case key, only while a reply is waiting.
  const pageFetch = PAGE.fetch;
  PAGE.fetch = function (input, init) {
    // Called on window, never on whatever `this` the caller used: the browser's fetch only accepts window.
    const p = pageFetch.apply(PAGE, arguments);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      const method = (init && init.method) || (input && input.method) || 'GET';
      // Jira's Team searches are counted (6.5), and requests are recorded while the Team recorder is on.
      const ended = watchRequest(method, url, init && init.body);
      p.then((r) => ended(r.status), () => ended('failed'));
      if (anyArmed() && isCreateRequest(method, url)) {
        p.then((r) => {
          if (r.ok) r.clone().json().then((j) => { const k = extractKey(j); if (k) handleCreated(k); }).catch(() => {});
        }).catch(() => {});
      }
    } catch (_) { /* never break Jira's request */ }
    return p;
  };

  const XHR = PAGE.XMLHttpRequest.prototype;
  const xhrOpen = XHR.open;
  const xhrSend = XHR.send;
  XHR.open = function (method, url) {
    this._chReq = { method, url };
    return xhrOpen.apply(this, arguments);
  };
  XHR.send = function (body) {
    try {
      const r = this._chReq;
      if (r) { // Jira's Team searches counted, requests recorded while the Team recorder is on (6.5)
        const ended = watchRequest(r.method, r.url, body);
        this.addEventListener('loadend', () => ended(this.status || 'failed'));
      }
      if (anyArmed() && r && isCreateRequest(r.method, r.url)) {
        this.addEventListener('loadend', () => {
          if (this.status >= 200 && this.status < 300) {
            try { const k = extractKey(JSON.parse(this.responseText)); if (k) handleCreated(k); } catch (_) { /* ignore */ }
          }
        });
      }
    } catch (_) { /* never break Jira's request */ }
    return xhrSend.apply(this, arguments);
  };

  // Backup: Jira's "… created" message links to the new case.
  function checkCreatedFlag(node) {
    if (node.nodeType !== 1) return;
    const links = node.matches('a[href*="/browse/"]') ? [node] : node.querySelectorAll('a[href*="/browse/"]');
    for (const a of links) {
      const flag = a.closest('[role="alert"], [data-testid*="flag"], [class*="flag" i], [id*="flag" i]');
      if (!flag || !/creat/i.test(flag.textContent || '')) continue;
      const km = a.getAttribute('href').match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/i);
      if (km) handleCreated(km[1].toUpperCase());
    }
  }

  // Clicking the form's Create button with a reply typed: send it once the case exists.
  // Skipped when a plugin sends the reply itself (see replySentByPlugin).
  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest && e.target.closest('button');
      if (!isFormCreateButton(btn)) return;
      // A plugin may send the reply itself; the internal note is always sent from here.
      const reply = replySentByPlugin() ? '' : getReplyText();
      const note = getNoteText();
      const box = document.getElementById(REPLY_ID);
      const imgs = images.slice();
      // (Images go with the reply in Reply to customer and Both mode, with the note in Internal mode.)
      if (reply || note || imgs.length) armReply(reply, note, imgs, sendsReply(box));
      else { replyArmed = ''; noteArmed = ''; imagesArmed = []; }
    },
    true
  );

  // ---------- Show form when ready: the create form kept hidden until the Call Handler has set it up ----------
  // From the moment Create is pressed (the button, Jira's shortcut, or a store call), the form is hidden while
  // Jira builds it and the Call Handler adds its panel and sets the defaults (Space, Work type, Team); then it's
  // shown all at once. A small spinner shows meanwhile, over Jira's dimmed background. It's never hidden longer
  // than CONFIG.HOLD_MAX_MS. When it's shown, the cursor goes to Summary, as Jira normally does.
  let holding = false, holdTimer = 0, holdSawForm = false;
  const HOLD_ID = `${ID}-hold`;

  function holdStyles() {
    if (document.getElementById(`${HOLD_ID}-css`)) return;
    const css = document.createElement('style');
    css.id = `${HOLD_ID}-css`;
    css.textContent = `
      html.bk-ch-holding [role="dialog"], html.bk-ch-holding [aria-modal="true"] { opacity:0 !important; pointer-events:none !important; }
      #${HOLD_ID} { position:fixed; inset:0; z-index:2147483000; display:flex; align-items:center; justify-content:center; pointer-events:none; }
      #${HOLD_ID} > div { display:flex; align-items:center; justify-content:center; width:64px; height:64px; border-radius:12px;
        background:var(--ds-surface-overlay, #fff); box-shadow:var(--ds-shadow-overlay, 0 8px 24px rgba(9,30,66,.25)); }
      #${HOLD_ID} span { width:28px; height:28px; box-sizing:border-box; border-radius:50%;
        border:3px solid var(--ds-border, #dcdfe4); border-top-color:var(--ds-icon-brand, #0c66e4); animation:bk-ch-spin .8s linear infinite; }
      @keyframes bk-ch-spin { to { transform:rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { #${HOLD_ID} span { animation-duration:2.4s; } }`;
    (document.head || document.documentElement).appendChild(css);
  }

  function startHold() {
    if (holding || preloading || !holdOn() || !isEnabled()) return;
    holding = true;
    holdSawForm = false;
    holdStyles();
    document.documentElement.classList.add('bk-ch-holding');
    if (!document.getElementById(HOLD_ID)) {
      const spin = document.createElement('div');
      spin.id = HOLD_ID;
      spin.setAttribute('role', 'status');
      spin.setAttribute('aria-label', 'Loading the create form');
      spin.innerHTML = '<div><span aria-hidden="true"></span></div>';
      document.body.appendChild(spin);
    }
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => endHold(false), CONFIG.HOLD_MAX_MS); // never hidden for longer than this
  }

  function endHold(ready) {
    if (!holding) return;
    holding = false;
    clearTimeout(holdTimer);
    document.documentElement.classList.remove('bk-ch-holding');
    const spin = document.getElementById(HOLD_ID);
    if (spin) spin.remove();
    // The cursor goes to Summary (not one of the boxes the defaults just filled in), as Jira normally does.
    const dialog = createDialog();
    const a = document.activeElement;
    // (6.8: the form's own header buttons too, e.g. Minimize, where Jira puts the cursor when the form opens.)
    if (ready && dialog && (!a || a === document.body || (dialog.contains(a) && a.matches('input[role="combobox"]:not(#bk-ch-rep-input), button[data-testid*="modal-header"]')))) {
      const sum = dialog.querySelector('input[name="summary"], #summary-field');
      if (sum) try { sum.focus({ preventScroll: true }); } catch (_) { /* fine */ }
    }
  }

  // The form is ready to show: the panel is on it and the defaults are done (or there's no form).
  function checkHold() {
    if (!holding) return;
    const dialog = createDialog();
    if (dialog) holdSawForm = true;
    else if (holdSawForm) { endHold(false); return; } // the form was closed while it was held
    const panel = document.getElementById(PANEL_ID);
    if (dialog && panel && dialog.contains(panel) && defaults.session === formSession && defaults.finished) endHold(true);
  }

  // Create pressed (by you, or by a store call's click): hold the form from that moment.
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest(CONFIG.CREATE_BUTTON) && !createDialog()) startHold();
  }, true);

  // ---------- Preload: a hidden practice open of Jira's create form ----------
  // Jira's first Create of a page load is slow because Jira loads the form's code and the fields for your Space;
  // later ones are quick because Jira keeps them. With "Preload create form" on, once Jira has loaded and you've
  // been idle a moment, the form is opened invisibly, left to finish building, and closed again (nothing is
  // filled in, so there's nothing to discard). Then your first real Create is as quick as a second one.
  // Rules: once per page load; only while this tab is visible, nothing else is open and no case is open (Jira fills
  // a Create from a case with that case's details, so it waits until you're on a queue or dashboard); the Call Handler and
  // store calls stay out of it, and plugins can see it on <html data-chs-preloading>. If you click Create while
  // it runs, the form simply appears, ready to use; any other click or key ends it straight away. If it can't
  // close the form, it shows it rather than leave anything invisible in the way.
  let preloading = false, preloadDone = false, preloadKeep = false, preloadAbort = false, lastInput = Date.now();
  let ownClick = false; // the preload's own click on Create (let through)
  let preloadCaseNoted = false; // the recorder has noted that the preload waits for a case to close (6.7)
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    document.addEventListener(ev, (e) => {
      if (!e.isTrusted) return; // only your own clicks and keys (not the script's typing into a field)
      lastInput = Date.now();
      if (!preloading) return;
      const create = e.target && e.target.closest && e.target.closest(CONFIG.CREATE_BUTTON);
      const editing = e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]');
      const createKey = ev === 'keydown' && e.key && e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey && !editing;
      if ((create && (ev === 'pointerdown' || ev === 'touchstart')) || createKey) {
        preloadKeep = true; // they want the form (Create, or Jira's "c" shortcut): show the one that's opening
        e.preventDefault();
        e.stopPropagation();
      } else {
        preloadAbort = true; // only shortens the wait: the form that's opening still gets closed
      }
    }, true);
  }
  // The click that follows a pointerdown on Create mustn't open a second form.
  document.addEventListener('click', (e) => {
    if (!ownClick && (preloading || preloadKeep) && e.target.closest && e.target.closest(CONFIG.CREATE_BUTTON)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  function preloadStyles() {
    if (document.getElementById(`${ID}-preload-css`)) return;
    const css = document.createElement('style');
    css.id = `${ID}-preload-css`;
    css.textContent = `
      html.bk-ch-preloading [role="dialog"], html.bk-ch-preloading [aria-modal="true"],
      html.bk-ch-preloading .atlaskit-portal:has([role="dialog"], [aria-modal="true"]) { opacity:0 !important; pointer-events:none !important; }`;
    (document.head || document.documentElement).appendChild(css);
  }

  async function preloadCreate() {
    if (preloadDone || preloading || !preloadOn() || !isEnabled()) return;
    const createBtn = document.querySelector(CONFIG.CREATE_BUTTON);
    const ready = createBtn && createBtn.getClientRects().length && document.visibilityState === 'visible' &&
      !createDialog() && !document.querySelector('[role="dialog"], [aria-modal="true"]') && !caseOpen() &&
      Date.now() - lastInput >= CONFIG.PRELOAD.idleMs && !(Store && Store.isBusy());
    if (!ready) {
      // 6.7: say once per page load (recorder) when it waits because a case is open: it runs only on a queue or
      // dashboard page (5.6). Blake's 6.6 timing log with Preload on was taken on a case page, so no preload ran.
      if (recOn && caseOpen() && !preloadCaseNoted) { preloadCaseNoted = true; recStep('Preload: waiting, a case is open (it runs on a queue or dashboard page)'); }
      setTimeout(preloadCreate, 2000); return; // try again shortly (only while it's on)
    }
    recStep('Preload: hidden open started');
    preloadDone = true;
    preloading = true;
    preloadKeep = false;
    preloadAbort = false;
    const root = document.documentElement;
    const before = document.activeElement;
    preloadStyles();
    root.classList.add('bk-ch-preloading');
    root.setAttribute('data-chs-preloading', '1');
    let dialog = null;
    try {
      // 1. Jira often starts loading its form when the mouse moves over Create: start that early.
      for (const t of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter']) {
        createBtn.dispatchEvent(new MouseEvent(t, { bubbles: t.endsWith('over'), cancelable: true }));
      }
      // 2. The hidden open: wait until Jira has finished building the form.
      ownClick = true;
      try { createBtn.click(); } finally { ownClick = false; }
      // From here the form Jira is opening is always dealt with: closed again, or shown if you asked for it
      // (Create). A click or key from you only cuts the wait for Jira to finish building it short.
      dialog = await waitFor(() => preloadKeep ? 'stop' : createDialog(), 20000, 100);
      if (dialog && dialog !== 'stop') {
        if (before && before.focus && before !== document.body) try { before.focus({ preventScroll: true }); } catch (_) { /* fine */ }
        let quietSince = Date.now(), lastSeen = lastFormChange;
        await waitFor(() => {
          if (preloadAbort || preloadKeep) return true;
          if (lastFormChange !== lastSeen) { lastSeen = lastFormChange; quietSince = Date.now(); }
          return Date.now() - quietSince >= 800 && !dialog.querySelector(BUSY);
        }, 8000, 100);
      }
    } catch (err) {
      log('preload:', err);
    }
    if (preloadKeep) {
      // You asked for the form meanwhile: show it (now, or as soon as Jira draws it), as a normal Create.
      finishPreload();
      return;
    }
    dialog = createDialog();
    if (!dialog) {
      // Jira hasn't drawn it yet (slow): keep it hidden a while longer and close it when it turns up.
      dialog = await waitFor(() => preloadKeep ? 'stop' : createDialog(), 20000, 150);
      if (preloadKeep) { finishPreload(); return; }
      if (dialog === 'stop') dialog = null;
    }
    // 3. Close it again (its Close or Cancel button; never Esc on the page).
    if (dialog) {
      const close = dialog.querySelector('button[aria-label="Close" i], button[aria-label*="close modal" i], button[aria-label*="close" i], button[data-testid*="close" i]') ||
        [...dialog.querySelectorAll('button')].find((b) => /^cancel$/i.test(b.textContent.trim()));
      if (close) close.click();
      await waitFor(() => {
        // Jira may ask "discard?" even for an untouched form: confirm it.
        const discard = [...document.querySelectorAll('[role="dialog"] button, [role="alertdialog"] button')]
          .find((b) => /^(discard|yes,? discard|leave|close without saving|don.?t save|delete draft)/i.test(b.textContent.trim()));
        if (discard) discard.click();
        return !createDialog();
      }, 5000, 150);
    }
    finishPreload();
    if (createDialog() && !preloadKeep) {
      pageToast('Preload couldn’t close the create form, so it’s shown instead.', 'warn', 6000);
    }
  }

  function finishPreload() {
    recStep('Preload: finished', { kept: preloadKeep });
    preloading = false;
    document.documentElement.classList.remove('bk-ch-preloading');
    document.documentElement.removeAttribute('data-chs-preloading');
    setTimeout(() => { preloadKeep = false; }, 600);
    queueTick(); // the Call Handler picks the form up now if it's still open
  }

  // ---------- Settings menu (the button next to Jira's Create button) ----------
  // The button opens a small menu of switches: Call handler, the store-call switches, and one per plugin
  // (separate Plugin- scripts; click-and-run plugins get a Run button instead).
  // More settings can be added to SETTINGS later.
  const TOGGLE_ID = 'bk-ch-toggle';
  const MENU_ID = 'bk-ch-menu';
  const ENABLED_KEY = 'call-handler-enabled';

  // Switch states are read from storage once and kept in memory (they're checked on every update).
  const settingCache = new Map();
  function readSetting(key, fallback) {
    if (!settingCache.has(key)) {
      let v = fallback;
      try { v = GM_getValue(key, fallback) !== false; } catch (_) { /* storage blocked */ }
      settingCache.set(key, v);
    }
    return settingCache.get(key);
  }
  function writeSetting(key, on) {
    settingCache.set(key, !!on);
    try { GM_setValue(key, !!on); } catch (_) { /* storage blocked */ }
  }

  const isEnabled = () => readSetting(ENABLED_KEY, CONFIG.TOGGLE_DEFAULT_ON);

  function setEnabled(on) {
    writeSetting(ENABLED_KEY, on);
    updateMenu();
    attach();
  }

  const PRELOAD_KEY = 'setting:preload-create';
  const preloadOn = () => readSetting(PRELOAD_KEY, true); // AIO starting value
  const HOLD_KEY = 'setting:hold-form';
  const holdOn = () => readSetting(HOLD_KEY, false);
  const QUICK_KEY = 'setting:quick-fill';
  const quickOn = () => false; // AIO build: Quick fill (test) is left out of Settings, so it stays off (setting:quick-fill unused)

  // Store-call switches, remembered in Tampermonkey (shared by all Jira tabs).
  const PUSH_KEY = 'setting:webex-push';
  const FACILITY_KEY = 'setting:facility-autofill';
  const pushOn = () => readSetting(PUSH_KEY, CONFIG.STORE.autoStart !== false);
  const facilityOn = () => readSetting(FACILITY_KEY, CONFIG.STORE.autoFillFacility !== false);

  // AIO build: the Settings menu's sections, in the order they're shown, each with a line about what it's for.
  // Quick fill (test) and Team recorder (debug) are left out of this menu: Quick fill stays off (quickOn), and the
  // Team recorder stays off unless it's switched on from the Tampermonkey menu. Storage keys are unchanged.
  const AIO_SECTIONS = [
    { name: 'Call handler', about: 'The side panel on Jira’s create form: find the caller, see their profile and past cases' },
    { name: 'Create form', about: 'How Jira’s create form opens' },
    { name: 'Store calls', about: 'Calls from a store: Webex opens the store’s Assets page and the case starts in Jira' },
    { name: 'Closing cases', about: 'Create & Close and the Close case button' },
    { name: 'Knowledge articles (KA Preview)', about: 'Find and read HD knowledge articles (KAs) without leaving Jira (Alt+K)' },
    { name: 'Plugins', about: 'Other add-ons. A switch turns one on or off; a Run button does its job once each time you click it' },
  ];
  // Built-in plugins shown in one of the sections above (by plugin name); any other plugin keeps its own section.
  const AIO_PLUGIN_SECTIONS = {
    'Plugin-Dropdown-Close': 'Closing cases',
    'Plugin-KAPreview': 'Knowledge articles (KA Preview)',
    'Plugin-KAPreview-Window': 'Knowledge articles (KA Preview)',
  };

  // Each switch in the menu: its section (group), label, a line about what it does, and how to read / change it.
  const SETTINGS = [
    {
      group: 'Call handler',
      id: 'call-handler',
      label: 'Call handler',
      about: 'Turns the whole Call Handler on or off: side panel, Reporter search and store calls',
      get: () => isEnabled(),
      set: (on) => setEnabled(on),
    },
    {
      group: 'Create form',
      id: 'preload',
      label: 'Preload create form',
      about: 'Loads Jira’s create form in the background after Jira opens, so your first Create is quick',
      get: () => preloadOn(),
      set: (on) => writeSetting(PRELOAD_KEY, on),
    },
    {
      group: 'Create form',
      id: 'hold',
      label: 'Show form when ready',
      about: 'Keeps the create form hidden until the Call Handler has set it up, then shows it all at once',
      get: () => holdOn(),
      set: (on) => writeSetting(HOLD_KEY, on),
    },
    {
      group: 'Store calls',
      id: 'webex',
      label: 'Webex call push',
      about: 'When Webex opens a store’s Assets page, the case starts by itself in your Jira tab',
      get: pushOn,
      set: (on) => writeSetting(PUSH_KEY, on),
    },
    {
      group: 'Store calls',
      id: 'facility',
      label: 'Auto-fill Facility',
      about: 'Store calls fill in the Facility field too, not just Reporter',
      get: facilityOn,
      set: (on) => writeSetting(FACILITY_KEY, on),
    },
  ];

  const GEAR = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentcolor" fill-rule="evenodd" d="M6.6 1h2.8l.4 1.9c.4.2.8.4 1.2.7l1.8-.6 1.4 2.4-1.4 1.3a5 5 0 0 1 0 1.4l1.4 1.3-1.4 2.4-1.8-.6c-.4.3-.8.5-1.2.7L9.4 15H6.6l-.4-1.9c-.4-.2-.8-.4-1.2-.7l-1.8.6-1.4-2.4 1.4-1.3a5 5 0 0 1 0-1.4L1.8 6.6l1.4-2.4 1.8.6c.4-.3.8-.5 1.2-.7zM8 10.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5"/></svg>';

  function menuStyles() {
    if (document.getElementById(TOGGLE_ID + '-css')) return;
    const css = document.createElement('style');
    css.id = TOGGLE_ID + '-css';
    css.textContent = `
      /* Its own item in the top bar's row, right after Create's; height, corners and text match Create's
         (set from Jira's Create button when it's placed). */
      #${TOGGLE_ID}-slot { display:inline-flex; align-items:center; align-self:center; flex:none; vertical-align:middle; }
      #${TOGGLE_ID} { display:inline-flex; align-items:center; justify-content:center; gap:6px; box-sizing:border-box;
        height:32px; margin:0; padding:0 10px; border:1px solid var(--ds-border, rgba(9,30,66,.14)); border-radius:3px;
        cursor:pointer; white-space:nowrap; flex:none;
        background:var(--ds-background-neutral, rgba(9,30,66,.06)); color:var(--ds-text-subtle, #44546f);
        font-family:inherit; font-size:14px; font-weight:500; line-height:1; vertical-align:middle; }
      #${TOGGLE_ID}:hover { background:var(--ds-background-neutral-hovered, rgba(9,30,66,.14)); }
      #${TOGGLE_ID}[aria-expanded="true"] { background:var(--ds-background-neutral-pressed, rgba(9,30,66,.2)); }
      #${TOGGLE_ID}:focus-visible { outline:2px solid var(--ds-border-focused, #388bff); outline-offset:2px; }
      #${TOGGLE_ID} svg { display:block; flex:none; }
      #${TOGGLE_ID} .s-chev { opacity:.8; }
      #${MENU_ID} { position:fixed; z-index:2147483600; width:320px; max-width:calc(100vw - 16px); box-sizing:border-box;
        max-height:calc(100vh - 80px); overflow-y:auto;
        padding:6px; border:1px solid var(--ds-border, #dcdfe4); border-radius:8px; background:var(--ds-surface-overlay, #fff);
        box-shadow:var(--ds-shadow-overlay, 0 8px 24px rgba(9,30,66,.25)); color:var(--ds-text, #172b4d);
        font:14px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      #${MENU_ID}[hidden] { display:none; }
      #${MENU_ID} .m-title + .m-item { margin-top:0; }
      #${MENU_ID} .m-note { padding:4px 10px 8px; font-size:12px; color:var(--ds-text-subtlest, #626f86); }
      #${MENU_ID} .m-item + .m-title, #${MENU_ID} .m-note + .m-title { margin-top:4px; border-top:1px solid var(--ds-border, #dcdfe4); padding-top:10px; }
      #${MENU_ID} .m-title { padding:6px 10px 4px; font-size:11px; font-weight:700; letter-spacing:.04em; text-transform:uppercase;
        color:var(--ds-text-subtlest, #626f86); }
      #${MENU_ID} .m-item { display:flex; align-items:center; gap:12px; width:100%; padding:9px 10px; border:0; border-radius:6px;
        background:none; color:inherit; font:inherit; text-align:left; cursor:pointer; }
      #${MENU_ID} .m-item:hover, #${MENU_ID} .m-item:focus-visible { background:var(--ds-background-neutral-subtle-hovered, #f1f2f4); outline:none; }
      #${MENU_ID} .m-item:focus-visible { box-shadow:inset 0 0 0 2px var(--ds-border-focused, #388bff); }
      #${MENU_ID} .m-text { flex:1; min-width:0; display:flex; flex-direction:column; }
      #${MENU_ID} .m-label { font-weight:600; }
      #${MENU_ID} .m-about { font-size:12px; color:var(--ds-text-subtle, #44546f); }
      #${MENU_ID} .m-track { position:relative; width:32px; height:18px; flex:none; border-radius:9px;
        background:var(--ds-background-neutral-bold, #758195); transition:background .15s; }
      #${MENU_ID} .m-knob { position:absolute; top:2px; left:2px; width:14px; height:14px; border-radius:50%; background:#fff;
        transition:transform .15s; }
      #${MENU_ID} .m-item[aria-checked="true"] .m-track { background:var(--ds-background-success-bold, #1f845a); }
      #${MENU_ID} .m-item[aria-checked="true"] .m-knob { transform:translateX(14px); }
      #${MENU_ID} .m-run { flex:none; padding:3px 12px; border-radius:12px; font-size:12px; font-weight:600;
        background:var(--ds-background-brand-bold, #0c66e4); color:var(--ds-text-inverse, #fff); }
      #${MENU_ID} .m-item:hover .m-run { background:var(--ds-background-brand-bold-hovered, #0055cc); }
      @media (prefers-reduced-motion: reduce) { #${MENU_ID} .m-track, #${MENU_ID} .m-knob { transition:none; } }
    `;
    (document.head || document.documentElement).appendChild(css);
  }

  // Every switch in the menu: the fixed ones, then one per plugin.
  // AIO build: sorted into AIO_SECTIONS' order (a plugin's own section that isn't listed goes just before Plugins).
  const aioSectionAt = (g) => { const i = AIO_SECTIONS.findIndex((s) => s.name === g); return i >= 0 ? i : AIO_SECTIONS.length - 1.5; };
  const allSettings = () => [...SETTINGS, ...pluginSettings()].map((it, n) => ({ it, n }))
    .sort((a, b) => aioSectionAt(a.it.group) - aioSectionAt(b.it.group) || a.n - b.n).map((x) => x.it);

  function buildMenu() {
    const menu = document.createElement('div');
    menu.id = MENU_ID;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Call handler settings');
    menu.hidden = true;
    let group = null;
    const items = allSettings();
    if (!plugins.size) items.push({ group: 'Plugins', note: 'No plugins found. Plugins are Tampermonkey scripts whose name starts with Plugin-.' });
    for (const item of items) {
      if (item.group !== group) { // a small heading above each group of switches
        group = item.group;
        const h = document.createElement('div');
        h.className = 'm-title';
        h.setAttribute('aria-hidden', 'true');
        h.textContent = group;
        menu.appendChild(h);
        const sectionAbout = (AIO_SECTIONS.find((s) => s.name === group) || {}).about; // AIO build: what the section is for
        if (sectionAbout) {
          const d = document.createElement('div');
          d.className = 'm-note m-section';
          d.setAttribute('aria-hidden', 'true');
          d.style.padding = '0 10px 6px';
          d.textContent = sectionAbout;
          menu.appendChild(d);
        }
      }
      if (item.note) { // plain text, not a switch
        const n = document.createElement('div');
        n.className = 'm-note';
        n.textContent = item.note;
        menu.appendChild(n);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-item';
      b.dataset.setting = item.id;
      if (item.action) { // a click-and-run plugin: a Run button instead of a switch
        b.setAttribute('role', 'menuitem');
        b.innerHTML = '<span class="m-text"><span class="m-label"></span><span class="m-about"></span></span>' +
          '<span class="m-run">Run</span>';
        b.querySelector('.m-label').textContent = item.label;
        b.querySelector('.m-about').textContent = item.about;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeMenu(false); // out of the way, so you can watch it work on the form
          item.run();
        });
        menu.appendChild(b);
        continue;
      }
      b.setAttribute('role', 'menuitemcheckbox');
      b.innerHTML = '<span class="m-text"><span class="m-label"></span><span class="m-about"></span></span>' +
        '<span class="m-track" aria-hidden="true"><span class="m-knob"></span></span>';
      b.querySelector('.m-label').textContent = item.label;
      b.querySelector('.m-about').textContent = item.about;
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        item.set(!item.get()); // the menu stays open, so you can change several
        updateMenu();
      });
      menu.appendChild(b);
    }
    // Keyboard: arrows move between items, Space/Enter flips a switch or runs a plugin, Esc or Tab closes the menu.
    menu.addEventListener('keydown', (e) => {
      const items = [...menu.querySelectorAll('.m-item')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        items[e.key === 'Home' ? 0 : items.length - 1].focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === 'Tab') {
        closeMenu(false);
      }
      e.stopPropagation(); // keep Jira's shortcuts out of it
    });
    document.body.appendChild(menu); // outside Jira's page, so plugins that trim the page never hide it
    return menu;
  }

  const menuEl = () => document.getElementById(MENU_ID);

  function updateMenu() {
    const menu = menuEl();
    if (menu) {
      const items = allSettings();
      for (const b of menu.querySelectorAll('.m-item')) {
        const item = items.find((x) => x.id === b.dataset.setting);
        if (item && !item.action) b.setAttribute('aria-checked', String(!!item.get()));
      }
    }
    const t = document.getElementById(TOGGLE_ID);
    if (t) t.title = allSettings().map((x) => `${x.label}: ${x.action ? 'Run button' : x.get() ? 'on' : 'off'}`).join(' · ');
  }

  function openMenu() {
    const t = document.getElementById(TOGGLE_ID);
    if (!t) return;
    const menu = menuEl() || buildMenu();
    updateMenu();
    menu.hidden = false;
    const r = t.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 6)}px`;
    menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)))}px`;
    t.setAttribute('aria-expanded', 'true');
    const first = menu.querySelector('.m-item');
    if (first) first.focus();
  }

  function closeMenu(refocus) {
    const menu = menuEl();
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    const t = document.getElementById(TOGGLE_ID);
    if (t) {
      t.setAttribute('aria-expanded', 'false');
      if (refocus) t.focus();
    }
  }

  // Clicking anywhere else, or resizing the window, closes the menu.
  document.addEventListener('mousedown', (e) => {
    const menu = menuEl();
    if (menu && !menu.hidden && !e.target.closest(`#${MENU_ID}, #${TOGGLE_ID}`)) closeMenu(false);
  }, true);
  window.addEventListener('resize', () => closeMenu(false));

  // Height, corners and text taken from Jira's Create button, so the two match.
  function sizeLikeCreate(t, createBtn) {
    const cs = getComputedStyle(createBtn);
    const h = Math.round(createBtn.getBoundingClientRect().height);
    if (h >= 24 && h <= 48) t.style.height = `${h}px`;
    if (cs.borderRadius) t.style.borderRadius = cs.borderRadius;
    if (cs.fontSize) t.style.fontSize = cs.fontSize;
    if (cs.fontWeight) t.style.fontWeight = cs.fontWeight;
    if (cs.fontFamily) t.style.fontFamily = cs.fontFamily;
  }

  const CHEVRON = '<svg class="s-chev" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentcolor" d="m14.53 6.03-6 6a.75.75 0 0 1-1.004.052l-.056-.052-6-6 1.06-1.06L8 10.44l5.47-5.47z"/></svg>';

  // Where the button goes is decided by measuring, not by guessing Jira's layout: it's tried right after the
  // Create button, then after each container around it in turn, and the first spot that passes is kept. A spot
  // passes when Create hasn't moved up or down or changed size, and Settings sits on the same line, to the right
  // of Create and close to it. Any small difference in height is then nudged level.
  let placedAfter = null; // the element the button was placed after
  function placeToggle() {
    const createBtn = document.querySelector(CONFIG.CREATE_BUTTON);
    if (!createBtn || !createBtn.getClientRects().length) return;
    let slot = document.getElementById(`${TOGGLE_ID}-slot`);
    let t = document.getElementById(TOGGLE_ID);
    if (slot && t && slot.contains(t) && placedAfter && placedAfter.isConnected &&
        slot.previousElementSibling === placedAfter && placedAfter.contains(createBtn)) return; // already in place
    menuStyles();
    if (!t) {
      t = document.createElement('button');
      t.id = TOGGLE_ID;
      t.type = 'button';
      t.setAttribute('aria-haspopup', 'menu');
      t.setAttribute('aria-expanded', 'false');
      t.setAttribute('aria-controls', MENU_ID);
      t.innerHTML = `${GEAR}<span>Settings</span>${CHEVRON}`;
      t.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const menu = menuEl();
        if (menu && !menu.hidden) closeMenu(false); else openMenu();
      });
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(); }
      });
    }
    if (!slot) {
      slot = document.createElement('div');
      slot.id = `${TOGGLE_ID}-slot`;
    }
    slot.appendChild(t);
    sizeLikeCreate(t, createBtn);
    slot.remove(); // measure Create as it is without the button
    const before = createBtn.getBoundingClientRect();
    const header = createBtn.closest('header, [role="banner"], nav') || document.body;

    // Every spot is measured; the closest one where Create stays put and Settings is beside it, on the same line,
    // is kept (a spot that moves Create is never used).
    const spots = [];
    for (let el = createBtn; el && el !== header && el !== document.body; el = el.parentElement) spots.push(el);
    const results = [];
    for (const after of spots) {
      const row = after.parentElement;
      const gap = row ? parseFloat(getComputedStyle(row).columnGap) : 0;
      const margin = gap > 0 ? '0' : '8px';
      slot.style.marginLeft = margin;
      slot.style.transform = '';
      after.insertAdjacentElement('afterend', slot);
      const c = createBtn.getBoundingClientRect();
      const r = t.getBoundingClientRect();
      const createStill = Math.abs(c.top - before.top) <= 1 && Math.abs(c.left - before.left) <= 120 && Math.abs(c.height - before.height) <= 1;
      const sameLine = Math.abs((r.top + r.height / 2) - (c.top + c.height / 2)) <= 8;
      const beside = r.left >= c.right - 1 && r.width > 0;
      if (createStill && sameLine && beside) results.push({ after, margin, dist: r.left - c.right });
      slot.remove();
    }
    // Closest first; when spots are about as close, the outermost one (a proper item in the top bar's row).
    results.sort((x, y) => (Math.round(x.dist / 4) - Math.round(y.dist / 4)) || (spots.indexOf(y.after) - spots.indexOf(x.after)));
    const best = results[0];
    const kept = best ? best.after : createBtn; // nothing passed: right after the button, as before
    slot.style.marginLeft = best ? best.margin : '8px';
    kept.insertAdjacentElement('afterend', slot);
    // Nudge it exactly level with Create.
    const c = createBtn.getBoundingClientRect();
    const r = t.getBoundingClientRect();
    const dy = Math.round(((c.top + c.height / 2) - (r.top + r.height / 2)) * 10) / 10;
    slot.style.transform = Math.abs(dy) >= 0.5 ? `translateY(${dy}px)` : '';
    placedAfter = kept;
    updateMenu();
  }



  // ---------- Plugins: separate Tampermonkey scripts named Plugin-"Plugin-Name" (older ones CHS-…) ----------
  // A plugin introduces itself two ways, so it connects however Tampermonkey runs each script and whichever
  // loads first: it writes its details onto the page's <html> element (data-chs-plugin-<name>), which every
  // script can see, and it sends a "callhandler:register" event. The Call Handler adds a switch for it under
  // Plugins in Settings and answers the same two ways: data-chs-state-<name> = on / off on <html>, and a
  // "callhandler:state" event. Plugins are off until you turn them on. Only short plain text is accepted from a
  // plugin, and only from names starting Plugin- (or the older CHS-). Event details are JSON text.
  // Click-and-run plugins (they introduce themselves with run: true) get a Run button instead of a switch and are
  // always told they're on. Run opens the create form if it isn't open, waits until Jira and the Call Handler
  // have set it up, then tells the plugin to run once, the same two ways: a "callhandler:run" event
  // ({ name, id }) and data-chs-run-<name> = that id on <html>. Each id is a single run.
  const PLUGIN_NAME = /^(Plugin|CHS)-[A-Za-z0-9 _.()-]{1,56}$/;
  const stripPrefix = (name) => name.replace(/^(Plugin|CHS)-/i, '');
  const plugins = new Map(); // name -> { name, label, about, version, run }
  const pluginKey = (name) => `plugin:${name}`;
  // AIO build: these plugins start switched on (until someone switches them off).
  const AIO_PLUGINS_ON = ["Plugin-Dropdown-Close"];
  const pluginOn = (name) => readSetting(pluginKey(name), AIO_PLUGINS_ON.includes(name));
  const isRunPlugin = (name) => !!(plugins.get(name) || {}).run;

  // "Plugin-My-Plugin" (or an older "CHS-My_Plugin") -> "my-plugin" (used in the attribute names)
  const pluginSlug = (name) => stripPrefix(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // A plugin renamed from CHS-… to Plugin-… keeps its switch: the first time the new name shows up, the old
  // name's on/off (same name apart from the prefix and - / _) is moved over to it.
  function carryOverSwitch(name) {
    if (!/^Plugin-/.test(name)) return;
    try {
      if (GM_getValue(pluginKey(name)) !== undefined) return; // it already has its own
      const slug = pluginSlug(name);
      const old = (typeof GM_listValues === 'function' ? GM_listValues() : [])
        .find((k) => k.startsWith('plugin:CHS-') && pluginSlug(k.slice(7)) === slug);
      if (!old) return;
      writeSetting(pluginKey(name), GM_getValue(old) === true);
      GM_deleteValue(old);
      log('plugin switch carried over:', old, '->', name);
    } catch (_) { /* storage blocked: it just starts off */ }
  }
  const root = () => document.documentElement;

  // Tells a plugin whether to run. The page attribute is only rewritten when it changes (every plugin watches
  // these, so an unchanged rewrite would wake them all for nothing); the event goes out when the state changes
  // or the plugin has just introduced itself (force).
  const sentState = new Map();
  function sendPluginState(name, force = false) {
    const on = isRunPlugin(name) || pluginOn(name); // a click-and-run plugin is always ready
    const val = on ? 'on' : 'off';
    const attr = `data-chs-state-${pluginSlug(name)}`;
    try { if (root().getAttribute(attr) !== val) root().setAttribute(attr, val); } catch (_) { /* page not ready */ }
    if (!force && sentState.get(name) === val) return;
    sentState.set(name, val);
    document.dispatchEvent(new CustomEvent('callhandler:state', { detail: JSON.stringify({ name, enabled: on }) }));
  }

  // Plugins in Settings: those that ask for their own category get it (shown after Store calls), the rest go
  // under "Plugins". In each category the switches come first and Run buttons last (so a click-and-run plugin
  // like Field Lock is at the bottom), whatever order the plugins load in.
  function pluginSettings() {
    const items = [...plugins.values()].map((p) => ({ ...p, group: AIO_PLUGIN_SECTIONS[p.name] || p.group })) // AIO build
      .map((p) => (p.run ? {
      group: p.group || 'Plugins',
      id: pluginKey(p.name),
      label: p.label,
      about: p.about || 'Runs once each time you click Run',
      action: true,
      run: () => runPlugin(p.name),
    } : {
      group: p.group || 'Plugins',
      id: pluginKey(p.name),
      label: p.label,
      about: p.about || `Plugin ${p.version ? `version ${p.version}` : ''}`.trim(),
      get: () => pluginOn(p.name),
      set: (on) => { writeSetting(pluginKey(p.name), on); sendPluginState(p.name); },
    }));
    const groups = [...new Set(items.map((i) => i.group).filter((g) => g !== 'Plugins')), 'Plugins'];
    const rank = (i) => groups.indexOf(i.group) * 2 + (i.action ? 1 : 0);
    return items.map((it, n) => ({ it, n })).sort((a, b) => rank(a.it) - rank(b.it) || a.n - b.n).map((x) => x.it);
  }

  // Rebuilds the menu when the list of plugins changes (keeping it open if it was).
  function refreshMenu() {
    const menu = menuEl();
    if (!menu) return;
    const wasOpen = !menu.hidden;
    menu.remove();
    if (wasOpen) openMenu(); else updateMenu();
  }

  const pluginText = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

  function onPluginRegister(e) {
    let d;
    try { d = typeof e.detail === 'string' ? JSON.parse(e.detail) : JSON.parse(JSON.stringify(e.detail)); } catch (_) { return; }
    registerPlugin(d, true);
  }

  // force: the plugin introduced itself just now (its event), so it gets its state even if nothing changed.
  function registerPlugin(d, force = false) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    const name = pluginText(d.name, 60);
    if (!PLUGIN_NAME.test(name)) return; // not a plugin
    const info = {
      name,
      label: stripPrefix(name).replace(/[-_]+/g, ' ').trim(),
      about: pluginText(d.about, 140),
      version: pluginText(d.version, 20),
      run: d.run === true, // click and run: a Run button instead of a switch
      group: pluginText(d.group, 40), // its own Settings category (e.g. 'KA Preview'); '' = under Plugins
    };
    const prev = plugins.get(name);
    const fresh = !prev;
    if (fresh) carryOverSwitch(name);
    plugins.set(name, info);
    if (!fresh && prev.about === info.about && prev.version === info.version && prev.run === info.run && prev.group === info.group && !force) return; // nothing new
    if (fresh) {
      try { // another tab flipped this plugin's switch: follow it here too
        GM_addValueChangeListener(pluginKey(name), (_k, _o, v, remote) => {
          if (!remote) return;
          settingCache.set(pluginKey(name), v === true);
          updateMenu();
          sendPluginState(name);
        });
      } catch (_) { /* older Tampermonkey */ }
      refreshMenu();
      log('plugin connected:', name, info.version);
    } else if (prev.run !== info.run || prev.group !== info.group) {
      refreshMenu(); // it changed between a switch and a Run button, or its category (an updated plugin)
    }
    sendPluginState(name, true); // tell it whether to run
  }
  document.addEventListener('callhandler:register', onPluginRegister);

  // A plugin asking for its own switch to be turned on or off (e.g. a keyboard shortcut). Only for plugins
  // that have introduced themselves; the switch then changes as if you'd flipped it in Settings.
  function pluginRequest(d) {
    if (!d || typeof d !== 'object') return;
    const name = pluginText(d.name, 60);
    if (!plugins.has(name) || typeof d.enabled !== 'boolean') return;
    writeSetting(pluginKey(name), d.enabled);
    updateMenu();
    sendPluginState(name);
  }
  document.addEventListener('callhandler:request', (e) => {
    try { pluginRequest(typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail); } catch (_) { /* ignored */ }
  });

  // The Run button of a click-and-run plugin: opens the create form if it isn't open, waits until it's ready
  // (Jira has built it and the Call Handler has set Space and Work type), then tells the plugin to run once.
  let runStarting = '';
  async function runPlugin(name) {
    const p = plugins.get(name);
    if (!p) return;
    if (runStarting) { pageToast(`${(plugins.get(runStarting) || {}).label || 'A plugin'} is still starting.`, 'warn', 4000); return; }
    runStarting = name;
    try {
      let dialog = createDialog();
      if (!dialog) {
        const create = document.querySelector(CONFIG.CREATE_BUTTON);
        if (!create) { pageToast(`${p.label}: couldn’t find Jira’s Create button to open the form.`, false); return; }
        for (const type of ['mousedown', 'mouseup', 'click']) {
          create.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
        }
        dialog = await waitFor(createDialog, 12000, 100);
        if (!dialog) { pageToast(`${p.label}: the create form didn’t open.`, false); return; }
      }
      await whenFormReady(dialog);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      try { root().setAttribute(`data-chs-run-${pluginSlug(name)}`, id); } catch (_) { /* page not ready */ }
      document.dispatchEvent(new CustomEvent('callhandler:run', { detail: JSON.stringify({ name, id }) }));
      log('plugin run:', name, id);
    } catch (err) {
      log('plugin run failed:', name, err);
    } finally {
      runStarting = '';
    }
  }

  // The create form, for plugins (so they don't each have to watch the page for it): the form itself is marked
  // data-chs-form-root, and <html data-chs-form> says where it is: "opening" (Jira is building it, the Call
  // Handler is setting it up), "ready" (its panel and defaults are done), and gone once it closes. A
  // "callhandler:form" event goes out with each change ({ state: "opening" | "ready" | "closed" }).
  let formSignal = '';
  function signalForm() {
    const dialog = createDialog();
    let next = '';
    if (dialog && !preloading) {
      if (!dialog.hasAttribute('data-chs-form-root')) dialog.setAttribute('data-chs-form-root', '');
      const panel = document.getElementById(PANEL_ID);
      const panelOn = !isEnabled() || !!(panel && dialog.contains(panel));
      next = panelOn && (!isEnabled() || (defaults.session === formSession && defaults.finished)) ? 'ready' : 'opening';
    }
    if (next === formSignal) return;
    formSignal = next;
    const r = root();
    if (r) { if (next) r.setAttribute('data-chs-form', next); else r.removeAttribute('data-chs-form'); }
    document.dispatchEvent(new CustomEvent('callhandler:form', { detail: JSON.stringify({ state: next || 'closed' }) }));
  }

  // A plugin can also mark the page busy while it changes the create form (data-chs-busy on <html>); the
  // Call Handler then holds off its own form changes and store calls until it's cleared (10 s at most).

  // Plugins' details on <html> (data-chs-plugin-<name>): all of them at the start, then only the ones that change.
  function scanPluginMarks(only = null) {
    const r = root();
    if (!r) return;
    const names = only || [...r.attributes].map((a) => a.name).filter((n) => n.startsWith('data-chs-plugin-'));
    for (const n of names) {
      const v = r.getAttribute(n);
      if (v == null) continue;
      try { registerPlugin(JSON.parse(v)); } catch (_) { /* not valid: ignored */ }
    }
  }
  const HOST_VERSION = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '3';
  // 6.12: another copy of the Call Handler in this tab (e.g. the AIO, or an old copy under another name) also puts
  // the panel's width on the create form, which leaves an empty strip and makes the form jump. Every copy writes its
  // version to <html data-chs-host>, so a value there before ours, or a different one after ours, is another copy.
  let otherCopy = '', otherCopyToldAt = 0;
  function warnOtherCopy() {
    if (Date.now() - otherCopyToldAt < 60000) return; // at most once a minute: the notes would stack up
    otherCopyToldAt = Date.now();
    const show = () => pageToast(`Two copies of the Call Handler are running in this tab (${HOST_VERSION} and ${otherCopy}). ` +
      'Both fit the side panel into the create form, which leaves a wide empty gap and can make the form jump. ' +
      'In Tampermonkey, turn off the one you don’t use (usually “Call_Handler AIO”), then reload Jira.', 'warn', 30000);
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
  }
  function noteOtherCopy(version) {
    if (otherCopy || !version) return;
    otherCopy = String(version);
    console.warn(`[Call_Handler] Another copy of the Call Handler is running in this tab (${otherCopy}).`);
    recStep('Another copy of the Call Handler is running in this tab', { other: otherCopy.slice(0, 30) });
    warnOtherCopy();
  }
  function startPluginHost() {
    const r = root();
    if (!r) return false;
    noteOtherCopy(r.getAttribute('data-chs-host')); // a copy that started before this one (6.12)
    r.setAttribute('data-chs-host', HOST_VERSION); // plugins can see the Call Handler is installed
    scanPluginMarks();
    // One pass over what changed on <html>: new or changed plugin details, a plugin's busy mark, and switch
    // requests (data-chs-request-<name> = on / off, read once and cleared).
    new MutationObserver((ms) => {
      const marks = new Set();
      let busyChanged = false;
      for (const m of ms) {
        const a = m.attributeName || '';
        if (!a.startsWith('data-chs-')) continue; // Jira's own attributes and classes: nothing to do
        if (a.startsWith('data-chs-plugin-')) marks.add(a);
        else if (a === 'data-chs-busy') busyChanged = true;
        else if (a === 'data-chs-host') { // a copy that started after this one (6.12)
          const v = r.getAttribute(a);
          if (v && v !== HOST_VERSION) noteOtherCopy(v);
        }
        else if (a.startsWith('data-chs-request-') && r.hasAttribute(a)) {
          const v = r.getAttribute(a);
          r.removeAttribute(a);
          const p = [...plugins.values()].find((x) => `data-chs-request-${pluginSlug(x.name)}` === a);
          if (p && (v === 'on' || v === 'off')) pluginRequest({ name: p.name, enabled: v === 'on' });
        }
      }
      if (marks.size) scanPluginMarks([...marks]);
      if (busyChanged) queueTick();
    }).observe(r, { attributes: true });
    return true;
  }
  if (!startPluginHost()) { // <html> doesn't exist yet at the very start of some page loads
    new MutationObserver((_m, o) => { if (startPluginHost()) o.disconnect(); }).observe(document, { childList: true });
  }

  // Plugins that loaded before the Call Handler introduce themselves again when they hear this.
  const announceToPlugins = () => document.dispatchEvent(new CustomEvent('callhandler:ready', { detail: JSON.stringify({ host: 'Call_Handler' }) }));
  announceToPlugins();

  // Tampermonkey menu → "Plugins: check": what's installed and connected on this page.
  function pluginReport() {
    const marks = root() ? [...root().attributes].filter((a) => a.name.startsWith('data-chs-plugin-')).map((a) => a.name.slice(16)) : [];
    const lines = [...plugins.values()].map((p) => `✔ ${p.name}${p.version ? ` ${p.version}` : ''}: connected, ${p.run ? 'Run button' : `switch ${pluginOn(p.name) ? 'on' : 'off'}`}`);
    for (const m of marks) if (![...plugins.values()].some((p) => pluginSlug(p.name) === m)) lines.push(`✖ ${m}: on the page but its details couldn't be read`);
    if (!lines.length) lines.push('No plugins found on this page. Check the plugin is installed and turned on in Tampermonkey, and its @name starts with Plugin-.');
    window.alert(`Call Handler ${HOST_VERSION}: plugins\n\n${lines.join('\n')}`);
  }
  try { GM_registerMenuCommand('Plugins: check', pluginReport); } catch (_) { /* older Tampermonkey */ }

  // ---------- Team recorder: switch and export (6.5) ----------
  // On / off (Settings → General, the Tampermonkey menu, or the badge's Off). Switching on starts a fresh log.
  function recApply(on, fresh) {
    recOn = !!on;
    settingCache.set(REC_KEY, recOn);
    if (recOn) {
      if (fresh) recLog.length = 0;
      rec('start', { script: 'Call_Handler', version: HOST_VERSION, page: recUrl(location.href), teamSearch: CONFIG.TEAM_SEARCH, team: CONFIG.DEFAULT_TEAM, quickFill: quickOn(), preload: preloadOn(), holdForm: holdOn() });
      recObserve();
    } else if (recObs) { recObs.disconnect(); recObs = null; }
    recBadge();
    updateMenu();
  }
  function recSet(on) {
    try { GM_setValue(REC_KEY, !!on); } catch (_) { /* storage blocked */ }
    recApply(on, true);
  }
  // The log as text: a header line, then one line per entry (time, kind, details as JSON).
  function recText() {
    const head = [
      `Call_Handler ${HOST_VERSION} · Team recorder · ${location.hostname} · exported ${new Date().toString().slice(0, 24)} · ${recLog.length} entries`,
      'Kept: event types, Team box parts, element ids/testids/roles, request paths (ids and query values removed), status codes and the script’s steps. No typed text, names, emails or case text.',
    ];
    return head.concat(recLog.map((x) => {
      const { t, kind, ...rest } = x;
      return `${t} ${String(kind).padEnd(6)} ${JSON.stringify(rest)}`;
    })).join('\n');
  }
  // Saves the log as a .txt file in Downloads.
  function recSave() {
    try {
      const url = URL.createObjectURL(new Blob([recText()], { type: 'text/plain' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Call_Handler Team log ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.txt`;
      document.documentElement.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      pageToast(`Team recorder: log saved to Downloads (${recLog.length} entries). Attach it for Claude.`);
    } catch (e) { pageToast(`Team recorder: couldn’t save the log (${e.message}).`, 'error'); }
  }
  // Copies the log to the clipboard; where the browser won't allow that, saves the file instead.
  async function recCopy() {
    try {
      await navigator.clipboard.writeText(recText());
      pageToast(`Team recorder: ${recLog.length} entries copied. Paste them to Claude.`);
    } catch (_) { recSave(); }
  }
  // The ⏺ badge (bottom left, on <html> so Jira's watchers ignore it) while the recorder is on.
  const REC_BADGE = 'bk-ch-rec';
  function recBadge() {
    const old = document.getElementById(REC_BADGE);
    if (!recOn) { if (old) old.remove(); return; }
    if (old) return;
    const r = document.documentElement;
    if (!r || !document.body) { setTimeout(recBadge, 300); return; }
    const b = document.createElement('div');
    b.id = REC_BADGE;
    Object.assign(b.style, {
      position: 'fixed', left: '12px', bottom: '12px', zIndex: 2147483646, display: 'flex', gap: '6px', alignItems: 'center',
      padding: '6px 8px', borderRadius: '8px', background: '#22272b', color: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,.35)',
      font: '12px/1.3 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    });
    const label = document.createElement('span');
    label.textContent = '⏺ Team recorder';
    label.style.color = '#f87168';
    b.appendChild(label);
    for (const [text, fn] of [['Copy log', recCopy], ['Save log', recSave], ['Off', () => recSet(false)]]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = text;
      Object.assign(btn.style, { padding: '2px 8px', border: '1px solid #738496', borderRadius: '4px', background: '#2c333a', color: '#fff', font: 'inherit', cursor: 'pointer' });
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
      b.appendChild(btn);
    }
    r.appendChild(b);
  }
  // Alt+Shift+L: copy the log (while the recorder is on).
  document.addEventListener('keydown', (e) => {
    if (recOn && e.isTrusted && e.altKey && e.shiftKey && !e.ctrlKey && e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); recCopy(); }
  }, true);
  try {
    GM_registerMenuCommand('Team recorder: on / off', () => recSet(!recOn));
    GM_registerMenuCommand('Team recorder: copy log', recCopy);
    GM_registerMenuCommand('Team recorder: save log', recSave);
  } catch (_) { /* older Tampermonkey */ }
  if (recOn) recApply(true, false); // on from an earlier page: keep recording on this one

  // Keep every open Jira tab in step when a switch changes in another tab.
  try {
    GM_addValueChangeListener(ENABLED_KEY, (_k, _o, v, remote) => { if (remote) { settingCache.set(ENABLED_KEY, v !== false); updateMenu(); attach(); } });
    for (const key of [PUSH_KEY, FACILITY_KEY]) {
      GM_addValueChangeListener(key, (_k, _o, v, remote) => { if (remote) { settingCache.set(key, v !== false); updateMenu(); } });
    }
    // Team recorder switched in another tab (6.5).
    GM_addValueChangeListener(REC_KEY, (_k, _o, v, remote) => { if (remote && (v === true) !== recOn) recApply(v === true, true); });
  } catch (_) { /* older Tampermonkey */ }

  // One watcher for the whole page: keeps the Settings button next to Create, the panel and fields on
  // the create form, and the Reply to customer box under Description. Changes made inside our own
  // panel, results list or menu are ignored, so typing there costs nothing.
  const OURS = `#${PANEL_ID}, #${ID}-loading, #bk-ch-rep-list, #bk-ch-rep-input, #${TOGGLE_ID}, #${TOGGLE_ID}-slot, #${MENU_ID}, #${REPLY_ID}, #${MORE_ID}, #${ID}-css, #${TOGGLE_ID}-css`;
  let tickQueued = false;
  // Each step runs on its own, so if one hits something unexpected the others still run.
  const safely = (fn) => { try { fn(); } catch (err) { log('update step failed:', err); } };
  function tick() {
    tickQueued = false;
    safely(() => { if (Store) Store.checkPage(); });
    safely(placeToggle);
    if (preloading) return; // the hidden practice open: leave Jira's form untouched
    if (!preloadDone && createDialog()) { // a form was opened: Jira has loaded it, no preload needed
      preloadDone = true;
      // 6.8: the recorder says so. Blake's 6.7 log with Preload on had Create clicked 3.8 s after the page loaded,
      // before the preload's first try (4 s, then 2 s with no clicks or keys), so nothing was preloaded.
      if (preloadOn()) recStep('Preload: not run, Create was opened first', { pageAgeMs: Math.round(performance.now()), firstTryMs: CONFIG.PRELOAD.startAfterMs, idleMs: CONFIG.PRELOAD.idleMs });
    }
    if (!formOpen && createDialog() && !preloadKeep) safely(startHold); // opened another way (e.g. Jira's shortcut)
    safely(attach);
    safely(injectReplyBox);
    safely(placeNoteBox);
    safely(checkHold);
    safely(signalForm);
  }
  function queueTick() {
    if (tickQueued) return;
    tickQueued = true;
    requestAnimationFrame(() => setTimeout(tick, 60));
  }
  // A change made by the script itself: our element added to or taken out of Jira's page.
  const ourNode = (n) => n.nodeType === 1 && n.matches(OURS);
  const onlyOurs = (m) => (m.addedNodes.length || m.removedNodes.length) &&
    [...m.addedNodes].every(ourNode) && [...m.removedNodes].every(ourNode);

  const DIALOGS = '[role="dialog"], [aria-modal="true"]';
  const pageWatcher = new MutationObserver((mutations) => {
    if (anyArmed()) safely(() => { for (const m of mutations) m.addedNodes.forEach(checkCreatedFlag); });
    let changed = false, inForm = false;
    for (const m of mutations) {
      if (inForm && !m.addedNodes.length) continue; // the form's change is known: only additions can bring another dialog
      const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!t || t.closest(OURS) || onlyOurs(m)) continue; // ignore what the script did itself
      changed = true;
      const dlg = t.closest(DIALOGS);
      if (!dlg) {
        // 6.9: a whole dialog added under <body> or one of Jira's portals (where its pop-ups go): look again too.
        if (m.addedNodes.length && (t === document.body || t.closest('.atlaskit-portal-container, .atlaskit-portal')) &&
            [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches(DIALOGS) || !!n.querySelector(DIALOGS)))) dialogMemo.at = 0;
        continue;
      }
      inForm = true;
      // 6.9: a dialog other than the remembered create form is being drawn (Jira drawing the form again for another
      // layout while the old one is still on the page): the next update looks for the create form again.
      const memo = dialogMemo.d; // a dialog inside the form (or around it) is the form itself
      if (!memo || !(memo.contains(dlg) || dlg.contains(memo))) { dialogMemo.at = 0; break; }
    }
    if (inForm) lastFormChange = Date.now();
    if (changed) queueTick();
  });


  // ═════════════════════════════ STORE CALLS ═════════════════════════════
  // Merged from "Jira Store Call Helper" 3.1.1. When a store's Assets page opens, it hands the store to
  // your main Jira tab, which opens Create and fills Reporter (Store123 / Rest123 / Tireshop123) and
  // Facility. It never submits. Kept in its own section so its tuned Facility filling stays as it was;
  // it shares the call handler's form lookup, Reporter path, messages and timing, and its concept list
  // lives in the side panel's Store call section.
  function storeCalls(CONFIG, hooks) {
  const TYPES = ['Store', 'Rest', 'Tireshop', 'Speedco'];
  const TEXT_INPUT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"])';
  // Jira's "Remove object" button on a chosen facility.
  const CMDB_REMOVE = '[data-testid="issue-field-cmdb-object-lazy.ui.card.button-delete"], button[id^="cmdb-object-remove-button-"]';
  const FACILITY_OPTION = '[role="option"], [role="menuitem"], [role="row"], [data-testid*="option" i], [data-testid*="result" i], li';
  const REMOVE_WORDS = /\b(remove|clear|delete|unlink|deselect)\b/i;
  const FONT = '-apple-system, Segoe UI, Roboto, sans-serif';

  // ─────────────────────────── Small helpers ───────────────────────────
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const lower = (s) => norm(s).toLowerCase().replace(/[’`]/g, "'");
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isVisible = (el) => !!el && (el.offsetParent !== null || el.getClientRects().length > 0);
  const labelOf = (el) => `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;


  // Wait until getter() returns the option(s) we want and they stop changing.
  // `nudge` runs at CONFIG.nudgeAfterMs if nothing has matched yet.
  // `abort` (optional) ends the wait early, e.g. when Jira replaced the box being typed into.
  async function waitForMatch(getter, nudge, abort) {
    const start = Date.now();
    const end = start + CONFIG.optionsTimeoutMs;
    const nudgeAt = [...(CONFIG.nudgeAfterMs || [])];
    let last = '', since = 0;
    while (Date.now() < end) {
      if (abort && abort()) return [];
      if (nudge && !last && nudgeAt.length && Date.now() - start >= nudgeAt[0]) {
        nudgeAt.shift();
        try { await nudge(); } catch (_) {}
      }
      let cur = [];
      try { cur = getter(); } catch (_) {}
      const sig = cur.map((e) => norm(e.textContent)).join('|');
      if (!cur.length) last = '';
      else if (sig !== last) { last = sig; since = Date.now(); }
      else if (Date.now() - since >= CONFIG.optionsSettleMs && cur.every((e) => e.isConnected)) return cur;
      await sleep(100);
    }
    return [];
  }

  // Create an element with styles, text and children.
  function el(tag, { style = {}, text, ...props } = {}, children = []) {
    const e = Object.assign(document.createElement(tag), props);
    Object.assign(e.style, style);
    if (text != null) e.textContent = text;
    e.append(...children);
    return e;
  }

  // Messages use the call handler's on-page message.
  const toast = (msg, type = 'ok', ms = 5000) => hooks.toast(msg, type, ms);


  // ───────────────────── Simulated typing (React-safe) ─────────────────────
  // Jira's pickers only search on real keystrokes, so text goes in the way a person
  // would enter it rather than being set in one go.
  const setNativeValue = (input, v) =>
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v);

  function click(target) {
    for (const t of ['mousedown', 'mouseup', 'click']) {
      target.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true }));
    }
  }

  function key(input, type, k) {
    const code = k.length !== 1 ? k : /\d/.test(k) ? 'Digit' + k : 'Key' + k.toUpperCase();
    const keyCode = k === 'Backspace' ? 8 : k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0;
    input.dispatchEvent(new KeyboardEvent(type, {
      key: k, code, keyCode, which: keyCode, charCode: type === 'keypress' ? k.charCodeAt(0) : 0,
      bubbles: true, cancelable: true,
    }));
  }

  // Insert text through the browser's own editing command when allowed; otherwise set
  // the value and fire the same input events a real edit would.
  function insert(input, text, inputType) {
    const before = input.value;
    try {
      if (document.execCommand('insertText', false, text) && input.value === before + text) return;
    } catch (_) {}
    input.dispatchEvent(new InputEvent('beforeinput', { data: text, inputType, bubbles: true, cancelable: true }));
    setNativeValue(input, before + text);
    input.dispatchEvent(new InputEvent('input', { data: text, inputType, bubbles: true }));
  }

  function deleteText(input, keep) {
    const before = input.value;
    try {
      if (document.execCommand('delete', false) && input.value === keep) return;
    } catch (_) {}
    setNativeValue(input, keep);
    if (input.value !== before) input.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
  }

  function typeChar(input, ch) {
    key(input, 'keydown', ch);
    key(input, 'keypress', ch);
    insert(input, ch, 'insertText');
    key(input, 'keyup', ch);
  }

  function pasteText(input, text) {
    const before = input.value;
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      const handled = !input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      if (handled && input.value !== before) return; // the picker handled the paste itself
    } catch (_) {}
    insert(input, text, 'insertFromPaste');
  }

  // Fill a picker's search box: paste all but the last character, then press the last
  // key for real (the "paste, then edit one character" that makes Jira search).
  // mode 'type' (6.6, the Team box): every character typed, whatever fillMode says; returns when the last one went in.
  async function typeInto(input, text, mode) {
    input.focus();
    click(input);
    await sleep(150);
    if (input.value) {
      try { input.select(); } catch (_) {}
      deleteText(input, '');
    }
    if ((mode || CONFIG.fillMode) === 'type') {
      let lastAt = 0;
      for (const ch of text) {
        lastAt = Date.now();
        typeChar(input, ch);
        await sleep(CONFIG.typeDelayMs);
      }
      return lastAt;
    }
    if (text.length > 1) {
      pasteText(input, text.slice(0, -1));
      await sleep(60);
    }
    typeChar(input, text.slice(-1));
  }

  // What you'd do by hand when the list doesn't open: delete the last character and
  // type it again.
  async function retypeLast(input) {
    const v = input.value;
    if (!v) return;
    input.focus();
    try { input.setSelectionRange(v.length, v.length); } catch (_) {}
    key(input, 'keydown', 'Backspace');
    deleteText(input, v.slice(0, -1));
    key(input, 'keyup', 'Backspace');
    await sleep(300);
    const at = Date.now(); // when the letter went in again (6.6: the Team default times its search from here)
    typeChar(input, v.slice(-1));
    return at;
  }

  // ─────────────────────── Store numbers and names ───────────────────────
  // Store numbers are XX, XXX or XXXX. 45 never matches 145 or 450; 123 never matches
  // 1234. A stray leading 0 on a 2-digit store (045) is still accepted.
  const stripZeros = (n) => String(parseInt(n, 10));
  function numPattern(n) {
    const s = stripZeros(n);
    return `(?<!\\d)${s.length <= 2 ? '0?' : ''}${s}(?!\\d)`;
  }

  // "Love's 123", "Love's 123 Arby's", "Love's 123 (Store)" ...
  function facilityRegex(n) {
    const body = escRe(CONFIG.facilityLabel)
      .replace(/['’]/g, "['’]")
      .replace(/\s+/g, '\\s*')
      .replace('\\{n\\}', numPattern(n));
    return new RegExp(body, 'i');
  }

  // Store123@..., "Store 123", Rest123, Tireshop123 ...
  function reporterRegex(type, n) {
    return new RegExp(`(^|[^a-z0-9])${escRe(CONFIG.reporterPrefix[type] || type)}[\\s_.\\-#]*${numPattern(n)}`, 'i');
  }

  // Read "Store 123" / "Rest123@..." / "Tireshop 45" / "Speedco123@..." → { type, n }.
  function parseStoreText(text) {
    const m = /(store|rest(?:aurant)?|tire\s*shop|speedco)[\s_.\-#]*0*(\d{1,4})(?!\d)/i.exec(text || '');
    if (!m) return null;
    const k = m[1].toLowerCase();
    const type = k.startsWith('store') ? 'Store' : k.startsWith('rest') ? 'Rest' : k.startsWith('speedco') ? 'Speedco' : 'Tireshop';
    return { type, n: stripZeros(m[2]) };
  }

  // Store number from "Site 123" / "Store #123" / "Love's 123".
  function siteNumberFromText(text) {
    const m =
      /\bSite\b[\s:#-]*0*(\d{1,4})(?!\d)/i.exec(text || '') ||
      /Store\s*(?:Number|No\.?|#)[\s:]*0*(\d{1,4})(?!\d)/i.exec(text || '') ||
      /Love['’]s[\s#-]*0*(\d{1,4})(?!\d)/i.exec(text || '');
    return m ? stripZeros(m[1]) : null;
  }

  // Of a store's facilities, the one(s) for this reporter type:
  //   Speedco → has a Speedco keyword; Tireshop → has a Truck Care/Tire keyword;
  //   Rest → has a restaurant keyword; Store → has none of them (shortest name if several).
  // Strict: returns nothing until the right kind is present, so a half-loaded list
  // never gets the wrong one clicked. Takes elements or label strings.
  // Facilities in CONFIG.facilityExclude (e.g. CNG) are never picked.
  const isExcluded = (text) =>
    (CONFIG.facilityExclude || []).some((k) => new RegExp('\\b' + escRe(k) + '\\b', 'i').test(norm(text)));
  function pickFacility(type, items) {
    const kw = (list) => new RegExp((list || []).map((k) => '\\b' + escRe(k).replace(/['’]/g, "['’]?")).join('|') || '(?!)', 'i');
    const speedco = kw(CONFIG.facilityKeywords.Speedco);
    const tire = kw(CONFIG.facilityKeywords.Tireshop);
    const rest = kw(CONFIG.facilityKeywords.Rest);
    const text = (e) => norm(typeof e === 'string' ? e : e.textContent);
    const usable = items.filter((e) => !isExcluded(text(e)));
    if (type === 'Speedco') return usable.filter((e) => speedco.test(text(e)));
    if (type === 'Tireshop') return usable.filter((e) => tire.test(text(e)) && !speedco.test(text(e)));
    if (type === 'Rest') return usable.filter((e) => rest.test(text(e)) && !tire.test(text(e)) && !speedco.test(text(e)));
    let plain = usable.filter((e) => !speedco.test(text(e)) && !tire.test(text(e)) && !rest.test(text(e)));
    // "Love's 356 (Store)": if any are marked as the store, use only those.
    const marked = plain.filter((e) => /\bstore\b/i.test(text(e)));
    if (marked.length) plain = marked;
    const shortest = Math.min(...plain.map((e) => text(e).length));
    return plain.filter((e) => text(e).length === shortest);
  }

  // The caller type a facility belongs to: Speedco → Speedco, Truck Care / Tire → Tireshop,
  // a restaurant brand → Rest, anything else → Store (same keywords as pickFacility).
  function conceptType(label) {
    const kw = (list) => new RegExp((list || []).map((k) => '\\b' + escRe(k).replace(/['’]/g, "['’]?")).join('|') || '(?!)', 'i');
    if (kw(CONFIG.facilityKeywords.Speedco).test(label)) return 'Speedco';
    if (kw(CONFIG.facilityKeywords.Tireshop).test(label)) return 'Tireshop';
    if (kw(CONFIG.facilityKeywords.Rest).test(label)) return 'Rest';
    return 'Store';
  }

  // The short name of a concept: "Love's 356 Arby's" → "Arby's", "Love's 356 (Store)" → "Store".
  function conceptName(label, n) {
    const short = norm(label.replace(facilityRegex(n), '')).replace(/^[\s\-–:]+/, '').replace(/^\((.*)\)$/, '$1').trim();
    return short || label;
  }

  // Every concept at a site (CNG and other excluded sites left out), in the order
  // Store > Rest > Tireshop > Speedco > Other. Each: { id, label, name, kind, type, raw }:
  //   kind = Store / Rest / Tireshop / Speedco / Other (shown in the list),
  //   type = the caller account it uses (Other concepts use the Store account).
  const KIND_ORDER = { Store: 0, Rest: 1, Tireshop: 2, Speedco: 3, Other: 4 };
  async function concepts(n) {
    const list = (await facilitiesFor(n)).filter((f) => !isExcluded(f.label));
    const storeLabel = pickFacility('Store', list.map((f) => f.label))[0];
    return list
      .map((f) => {
        let kind = conceptType(f.label);
        if (kind === 'Store' && f.label !== storeLabel) kind = 'Other'; // not a restaurant, tire shop or the store
        return { ...f, kind, type: kind === 'Other' ? 'Store' : kind, name: conceptName(f.label, n) };
      })
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.label.localeCompare(b.label));
  }

  // True when `s` appears in `text` as a whole value ("Store12" never matches "Store123").
  function hasWhole(text, s) {
    return !!s && new RegExp(`(^|[^a-z0-9])${escRe(lower(s))}(?![a-z0-9])`).test(lower(text));
  }

  // Of the facility names the API found, the longest one this text contains
  // ("Love's 123 Arby's" contains "Love's 123", so it counts as the Arby's one).
  function bestLabel(text, labels) {
    return labels.filter((l) => hasWhole(text, l)).sort((a, b) => b.length - a.length)[0] || null;
  }

  // ──────────────────── Jira / Assets API (read-only) ────────────────────
  // Uses your existing Jira login. Only lookups; nothing is created or changed.
  async function http(path, { method = 'GET', body } = {}) {
    const res = await apiFetch(location.origin + path, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Atlassian-Token': 'no-check',
        'X-ExperimentalApi': 'opt-in',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) {}
    if (!res.ok) {
      const parts = data ? [data.errorMessage, ...(data.errorMessages || []), data.message].filter(Boolean) : [];
      throw new Error(`HTTP ${res.status} ${parts.join('; ') || text.slice(0, 150)}`.trim());
    }
    return data;
  }

  let workspaceCache = CONFIG.assetsWorkspaceId || GM_getValue('store:' + 'assetsWorkspaceId', '');
  async function workspaceId() {
    if (workspaceCache) return workspaceCache;
    const r = await http('/rest/servicedeskapi/assets/workspace');
    const id = r && r.values && r.values[0] && r.values[0].workspaceId;
    if (!id) throw new Error('Could not find the Assets workspace.');
    GM_setValue('store:' + 'assetsWorkspaceId', (workspaceCache = id));
    return id;
  }

  const assetsApi = async (path, opts) => http(`/gateway/api/jsm/assets/workspace/${await workspaceId()}/v1${path}`, opts);

  // All facilities named like this store number.
  async function apiFacilities(n) {
    const scope = CONFIG.facilityObjectType ? `objectType = "${CONFIG.facilityObjectType}" AND ` : '';
    const r = await assetsApi('/object/aql?startAt=0&maxResults=200&includeAttributes=false', {
      method: 'POST',
      body: { qlQuery: `${scope}Name LIKE "${stripZeros(n)}"` },
    });
    const re = facilityRegex(n);
    return ((r && r.values) || [])
      .map((o) => ({ id: String(o.id), label: norm(o.label || o.name), type: o.objectType && o.objectType.name, raw: o }))
      .filter((o) => re.test(o.label));
  }

  // Jira accounts whose email or name is <Prefix><number>.
  async function apiReporters(type, n) {
    const want = reporterRegex(type, n);
    const term = (CONFIG.reporterPrefix[type] || type) + stripZeros(n);
    const users = (await http(`/rest/api/3/user/search?query=${encodeURIComponent(term)}&maxResults=50`)) || [];
    const found = new Map();
    for (const u of users) {
      const email = u.emailAddress || '';
      const name = u.displayName || '';
      if (u.accountId && (want.test(email) || want.test(name))) found.set(u.accountId, { id: u.accountId, email, name, raw: u });
    }
    return [...found.values()];
  }

  // Store number of the Assets object you're viewing ("Site 123").
  async function apiSiteNumber(objectId) {
    const o = await assetsApi(`/object/${objectId}`);
    return siteNumberFromText(o && (o.label || o.name));
  }

  // Lookups are remembered for a few minutes, and when a store is in the form the accounts for all
  // three caller types are fetched ahead of time, so switching Store / Rest / Tireshop doesn't wait
  // on the API.
  const lookupCache = new Map();
  function remembered(key, make, ms = 5 * 60000) {
    const hit = lookupCache.get(key);
    if (hit && Date.now() - hit.at < ms) return hit.p;
    const p = make();
    lookupCache.set(key, { at: Date.now(), p });
    p.catch(() => lookupCache.delete(key)); // never remember a failure
    return p;
  }
  const facilitiesFor = (n) => remembered(`f|${stripZeros(n)}`, () => apiFacilities(n));
  const reportersFor = (type, n) => remembered(`r|${type}|${stripZeros(n)}`, () => apiReporters(type, n));
  function prefetch(n) {
    if (!n) return;
    if (CONFIG.useApi) facilitiesFor(n).catch(() => {});
    TYPES.forEach((t) => reportersFor(t, n).catch(() => {}));
  }

  // Look the exact reporter + facility up before the pop-up is touched.
  // facility (optional) = the exact concept picked in the side panel; otherwise it's worked out from type.
  async function lookup(type, n, facility = null) {
    const plan = { reporter: null, facility: null, facilityLabels: [], notes: [] };
    // With Auto-fill Facility off, only the Reporter account is needed, so the Facility lookup is skipped.
    const needFacility = CONFIG.useApi && hooks.facilityOn();
    const [f, r] = await Promise.allSettled([
      needFacility ? facilitiesFor(n) : Promise.resolve(null),
      reportersFor(type, n),
    ]);
    if (facility) plan.facility = facility; // the concept you picked

    if (f.status === 'fulfilled' && f.value === null) {
      // Facility not needed (auto-fill off), or API lookups turned off (the pop-up's options are read instead).
    } else if (f.status === 'rejected') {
      plan.notes.push(`Facility lookup failed (${f.reason.message}); reading the pop-up instead.`);
    } else if (!f.value.length) {
      plan.notes.push(`Assets found no facility for store ${n}; reading the pop-up instead.`);
    } else {
      plan.facilityLabels = f.value.map((o) => o.label);
      const picked = facility ? [facility] : [...new Set(pickFacility(type, plan.facilityLabels))];
      if (picked.length !== 1) {
        throw new Error(
          `Assets has ${f.value.length} facilities for store ${n}, and ${picked.length ? 'several' : 'none'} fit ${type}:\n` +
            plan.facilityLabels.map((l) => '• ' + l).join('\n') +
            (picked.length ? '' : '\nAdd the right brand to CONFIG.facilityKeywords.')
        );
      }
      plan.facility = picked[0];
    }

    if (r.status === 'rejected') {
      plan.reporterError = r.reason.message; // e.g. "Jira took too long to answer"
    } else if (r.value.length > 1) {
      throw new Error(`Several Jira accounts match ${type} ${n}:\n${r.value.map((u) => '• ' + (u.email || u.name)).join('\n')}`);
    } else if (!r.value.length) {
      plan.notes.push(`No Jira account found for ${type} ${n}.`);
    } else {
      plan.reporter = r.value[0];
    }
    log('lookup', plan);
    return plan;
  }

  // ─────────────────────── Finding things in Jira ───────────────────────
  // The open create form (shared with the call handler, which looks it up once per update).
  const findModal = () => hooks.createDialog();

  // The top-bar "Create" button that opens the pop-up.
  function findGlobalCreate() {
    const b =
      document.querySelector('[data-testid="atlassian-navigation--create-button"], #createGlobalItem') ||
      [...document.querySelectorAll('button, a')].find((x) => norm(x.textContent) === 'Create' && !x.closest('[role="dialog"]') && isVisible(x));
    return b ? b.closest('button, a') || b : null;
  }

  function findLabel(modal, name) {
    const want = name.toLowerCase();
    const is = (e) => norm(e.textContent).replace(/\*/g, '').trim().toLowerCase() === want && isVisible(e);
    // Fast path: Jira's field labels are <label> / <legend>.
    const quick = [...modal.querySelectorAll('label, legend')].find(is);
    if (quick) return quick;
    const hits = [...modal.querySelectorAll('span, div, h3, h4, p')].filter(is);
    return hits.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0] || null;
  }

  // Does `box` also contain a different field's label (i.e. we've gone past our field)?
  function holdsOtherField(box, label) {
    return [...box.querySelectorAll('label, legend')].some((l) => l !== label && !l.contains(label) && !label.contains(l) && norm(l.textContent));
  }

  // The nearest wrapper around `label` that passes `test`, never going past the field
  // itself, so we can't wander into another field (e.g. the Reporter's Clear button).
  function fieldBox(label, test) {
    let box = label;
    for (let i = 0; i < 8 && box.parentElement; i++) {
      box = box.parentElement;
      if (holdsOtherField(box, label)) return null;
      if (test(box)) return box;
    }
    return null;
  }

  // The outermost wrapper that still holds only this field.
  function fieldWrapper(label) {
    let box = label;
    for (let i = 0; i < 8 && box.parentElement && !holdsOtherField(box.parentElement, label); i++) box = box.parentElement;
    return box === label ? null : box;
  }

  // ─────────────────────────────── Reporter ───────────────────────────────
  function reporterField(modal) {
    const label = findLabel(modal, 'Reporter');
    const box = label && fieldBox(label, (b) => b.querySelector(TEXT_INPUT));
    return box ? { label, box, input: box.querySelector(TEXT_INPUT) } : null;
  }

  function reporterText(modal) {
    const f = reporterField(modal);
    return f ? norm(f.box.textContent.replace(f.label.textContent, '')) : '';
  }


  // Reporter: the account found by the lookup is set through the call handler's one Reporter path
  // (setReporterAccount), then checked; one more try if Jira dropped it while redrawing.
  async function setReporter(modal, type, n, user) {
    const term = (CONFIG.reporterPrefix[type] || type) + stripZeros(n);
    if (!user) throw new Error(`No Jira account found for ${type} ${n} (looked up ${term}), so the Reporter wasn't set.`);
    const account = user.raw || { accountId: user.id, displayName: user.name, emailAddress: user.email };
    const want = reporterRegex(type, n);
    const showsIt = () => {
      const t = reporterText(findModal() || modal);
      return want.test(t) || hasWhole(t, user.name) || hasWhole(t, user.email);
    };
    hooks.setStoreFilling(true);
    try {
      if (showsIt()) return 'already';
      let lastErr = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const why = await hooks.setReporterAccount(account);
          if (!why && (await waitFor(showsIt, 3000, 50))) {
            hooks.showProfile(account);
            return account.displayName || account.emailAddress;
          }
          lastErr = new Error(why ? `Reporter not set: ${why}.` : `Picked ${term} for Reporter, but Jira didn't keep it.`);
        } catch (e) {
          lastErr = e;
        }
        log('reporter attempt', attempt, 'failed:', lastErr && lastErr.message);
        await sleep(800); // let Jira finish redrawing before the second try
      }
      throw lastErr;
    } finally {
      hooks.setStoreFilling(false);
    }
  }

  // ─────────────────────────────── Facility ───────────────────────────────
  // Everything about the Facility field, looked up fresh each time because Jira
  // redraws the form (after the Reporter is picked, after a removal, ...).
  function facilityField(modal) {
    const hasAdd = (b) => [...b.querySelectorAll('button')].some((x) => /add object/i.test(x.textContent));
    const hasRemove = (b) => !!b.querySelector(CMDB_REMOVE) ||
      [...b.querySelectorAll('button, [role="button"], [aria-label], [title]')].some((x) =>
        REMOVE_WORDS.test(labelOf(x)) || (x.tagName === 'BUTTON' && /^(remove object|[×✕✖x])$/i.test(norm(x.textContent))));

    const label = () => findLabel(modal, 'Facility');
    const box = () => {
      const lab = label();
      return lab && (fieldBox(lab, (b) => hasAdd(b) || hasRemove(b)) ||
        fieldBox(lab, (b) => b.querySelector('button, [role="button"]')) ||
        fieldWrapper(lab));
    };
    const search = () => {
      const lab = label();
      const inp = lab && (fieldWrapper(lab) || lab.parentElement).querySelector(TEXT_INPUT);
      return inp && isVisible(inp) ? inp : null;
    };
    const value = () => {
      const lab = label(), b = box();
      return b ? norm(b.textContent.replace(lab.textContent, '')) : '';
    };
    const addButton = () => {
      const b = box();
      return b && [...b.querySelectorAll('button')].find((x) => /add object/i.test(x.textContent));
    };
    // The chosen value's remove button: Jira's own first, then anything labelled
    // remove/clear, then the field's only icon-only button.
    const removeButton = () => {
      const b = box();
      if (!b || addButton()) return null;
      const direct = b.querySelector(CMDB_REMOVE) ||
        [...b.querySelectorAll('button, [role="button"]')].find((x) =>
          !/add object/i.test(x.textContent) && (REMOVE_WORDS.test(labelOf(x) + ' ' + x.textContent) || /^[×✕✖x]$/i.test(norm(x.textContent))));
      if (direct) return direct;
      const icon = [...b.querySelectorAll('[aria-label], [title]')].find((x) => REMOVE_WORDS.test(labelOf(x)));
      if (icon) return icon.closest('button, [role="button"]') || icon;
      const iconOnly = [...b.querySelectorAll('button, [role="button"]')].filter((x) => !norm(x.textContent));
      return iconOnly.length === 1 ? iconOnly[0] : null;
    };
    // Empty = "+ Add object" showing, or the search box open with no value chosen.
    const isEmpty = () => {
      if (addButton()) return true;
      const b = box();
      return !!search() && !!b && !b.querySelector(CMDB_REMOVE);
    };
    return { label, box, search, value, addButton, removeButton, isEmpty };
  }

  // Remove the chosen facility (or facilities), like clicking its ⊗.
  async function clearFacility(field) {
    for (let i = 0; i < 5; i++) {
      const b = await waitFor(field.box, 3000, 50);
      if (!b || field.isEmpty()) return true;
      // Some versions only show the ⊗ while the mouse is over the value.
      b.querySelectorAll('*').forEach((x) => x.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
      const btn = field.removeButton();
      if (!btn) return false;
      click(btn);
      // Carry on as soon as Jira has taken it out (or shows the next value).
      await waitFor(() => field.box() && (field.isEmpty() || (!btn.isConnected && field.removeButton())), 8000, 50);
    }
    return field.isEmpty();
  }

  // Open the Facility search box: click "+ Add object", or use the box Jira already
  // opened. Makes sure Jira didn't swap it out while it was getting ready.
  async function openFacilitySearch(field) {
    for (let i = 0; i < 3; i++) {
      let input = field.search();
      const add = !input && field.addButton();
      if (add) {
        const before = new Set(document.querySelectorAll('input'));
        click(add);
        input = await waitFor(() => {
          const fresh = [...document.querySelectorAll(TEXT_INPUT)].find((x) => !before.has(x) && isVisible(x));
          const a = document.activeElement;
          return fresh || (a && a.tagName === 'INPUT' && !before.has(a) ? a : null);
        }, 5000, 100);
      }
      if (!input) {
        await sleep(500);
        continue;
      }
      await sleep(CONFIG.beforeTypingDelayMs);
      if (input.isConnected && isVisible(input)) return input;
      log('facility search box was replaced, opening it again');
    }
    return null;
  }

  // Set the Facility for this store and type. `target` is the exact name from the
  // API (if available) and `labels` all of this store's facility names.
  async function setFacility(modal, type, n, target, labels = []) {
    const field = facilityField(modal);
    if (!field.label()) throw new Error('Could not find the Facility field in the form.');
    if (!field.box()) throw new Error('Could not find the Facility picker in the form.');
    const re = facilityRegex(n);

    const current = field.value();
    const already = target ? bestLabel(current, labels) === target : re.test(current) && pickFacility(type, [current]).length === 1;
    if (already) return 'already';

    // A different facility is chosen (switching type, or Set Facility on a filled form).
    if (!field.isEmpty()) {
      await clearFacility(field);
      if (!(await waitFor(field.isEmpty, 8000, 50))) {
        throw new Error(`Couldn't clear the old Facility.\nIt shows: "${field.value().slice(0, 120)}"\nSet it by hand, and send me this message.`);
      }
    }

    let input = await openFacilitySearch(field);
    if (!input) throw new Error('The Facility search box did not open.');

    // With the API we know the exact name, so search for it and click only that.
    const term = target || stripZeros(n);
    const anyStoreShowing = () => [...document.querySelectorAll(FACILITY_OPTION)].some((e) => isVisible(e) && re.test(e.textContent));
    const seen = [];
    await typeInto(input, term);

    const matches = await waitForMatch(
      () => {
        const all = [...document.querySelectorAll(FACILITY_OPTION)].filter(isVisible);
        seen.splice(0, seen.length, ...all.map((e) => norm(e.textContent)).filter(Boolean).slice(0, 6));
        let hits = all.filter((e) => (target ? bestLabel(e.textContent, labels) === target : re.test(e.textContent)));
        hits = hits.filter((e) => !isExcluded(e.textContent)); // never a CNG site
        hits = hits.filter((e) => !hits.some((o) => o !== e && e.contains(o))); // innermost only
        const uniq = [...new Map(hits.map((e) => [norm(e.textContent), e])).values()];
        return target ? uniq.slice(0, 1) : pickFacility(type, uniq);
      },
      // Nudge: reopen the search if Jira swapped it out, else retype the last character.
      async () => {
        if (anyStoreShowing()) return;
        if (input.isConnected) return retypeLast(input);
        const fresh = await openFacilitySearch(field);
        if (fresh) await typeInto((input = fresh), term);
      }
    );
    log('facility', term, matches.map((e) => norm(e.textContent)));

    if (matches.length === 1) {
      const picked = norm(matches[0].textContent);
      click(matches[0]);
      // Done as soon as the Facility field shows it (it used to always wait 0.7 s).
      await waitFor(() => {
        const v = field.value();
        return target ? bestLabel(v, labels) === target : re.test(v);
      }, 3000, 50);
      return picked;
    }
    if (matches.length > 1) {
      throw new Error(`Several facilities match ${type} ${n}:\n${matches.map((m) => '• ' + norm(m.textContent)).join('\n')}\nPick one yourself.`);
    }
    throw new Error(
      (target ? `Assets says the facility is "${target}", but it didn't show up in the Facility search.`
        : `No facility matched "${CONFIG.facilityLabel}" for ${n}.`) +
        (seen.length ? `\nOptions I could see:\n${seen.map((s) => '• ' + s).join('\n')}` : '\nNo options appeared.')
    );
  }

  // ──────────────────────────── Filling the pop-up ────────────────────────────
  let busy = false;

  // Set Reporter (optional) and Facility for this store and type.
  // fresh = a form that has just opened (a store call from the Assets page); switching caller type or
  // Set Facility on a form you're already in skips the start pause.
  async function fillForm(modal, type, n, { reporter, fresh = false, facility = null }) {
    if (busy) return;
    busy = true;
    const unlock = hooks.lockFields ? hooks.lockFields('store fill') : () => {}; // 6.10: the form's fields are locked until it's filled
    try {
      prefetch(n); // the other caller types for this store, ready for a switch
      const [plan] = await Promise.all([lookup(type, n, facility), sleep(fresh ? CONFIG.startDelayMs : 0)]);
      if (plan.notes.length) toast(plan.notes.join('\n'), 'warn', 7000);

      if (reporter) {
        if (!plan.reporter && plan.reporterError) {
          throw new Error(`Couldn’t look up the ${type} ${n} account (${plan.reporterError}). Try again in a moment.`);
        }
        await setReporter(findModal() || modal, type, n, plan.reporter);
        await sleep(CONFIG.afterReporterDelayMs);
      }
      if (!hooks.facilityOn()) {
        // Auto-fill Facility is off in Settings: the Facility is left for you.
        if (reporter) toast(`${type} ${n}: Reporter set. Facility auto-fill is off, so set the Facility yourself.`);
        if (hooks.onStoreFilled) hooks.onStoreFilled({ type, n: stripZeros(n), facility: plan.facility || '', facilitySet: false });
        return;
      }
      // Jira may have redrawn the form after the Reporter changed: use the current one.
      const fac = await setFacility(findModal() || modal, type, n, plan.facility, plan.facilityLabels);
      if (reporter || fac !== 'already') {
        const facName = fac === 'already' ? plan.facility || 'Facility' : fac;
        toast(`${type} ${n}: ${reporter ? 'Reporter and ' : ''}${facName} set. Add your notes.`);
      }
      if (hooks.onStoreFilled) hooks.onStoreFilled({ type, n: stripZeros(n), facility: plan.facility || (fac !== 'already' ? fac : '') });
    } catch (err) {
      toast(err.message, 'error', 12000);
    } finally {
      unlock();
      busy = false;
    }
  }

  function focusNotes(modal) {
    try {
      const target = CONFIG.focusAfter === 'reply' ? hooks.replyBox()
        : CONFIG.focusAfter === 'description'
        ? modal.querySelector('.ProseMirror, [contenteditable="true"]')
        : CONFIG.focusAfter === 'summary' ? modal.querySelector('input[name="summary"], #summary') : null;
      if (target) target.focus();
    } catch (_) {}
  }

  // A store call reached this tab: open the pop-up and fill it in.
  let callRunning = false; // a store call is under way (from opening the form to the cursor in the notes)
  async function runJob(job) {
    callRunning = true;
    try { await runJobSteps(job); } finally { callRunning = false; }
  }
  async function runJobSteps(job) {
    toast(`Opening a new case for store ${job.n}…`);
    prefetch(job.n); // the accounts and concepts load while the form opens
    if (hooks.preloading()) await waitFor(() => !hooks.preloading(), 30000, 200); // let a preload finish first
    let modal = findModal();
    if (!modal) {
      const create = await waitFor(findGlobalCreate, 45000, 300); // a fresh tab may still be loading
      if (!create) throw new Error("Could not find Jira's Create button on this page.");
      click(create);
      modal = await waitFor(findModal, 12000, 100);
    }
    if (!modal) throw new Error('The create window did not open.');
    // Wait until Jira has finished building the form and the call handler has set Space and Work type,
    // so the Reporter and Facility aren't filled into a form that's about to redraw.
    await hooks.whenFormReady(modal);

    const heading = modal.querySelector('h1, h2, [data-testid*="title"]');
    const title = norm(heading && heading.textContent);
    if (CONFIG.requestTypeName && title && !title.toLowerCase().includes(CONFIG.requestTypeName.toLowerCase())) {
      toast(`The form is "${title}", not "${CONFIG.requestTypeName}". Switch it if needed.`, 'warn', 7000);
    }
    await fillForm(modal, job.type, job.n, { reporter: true, fresh: true });
    callRunning = false; // the Team default can go now…
    await hooks.whenDefaultsDone(); // …and the notes get the cursor once it's done,
    if (!hooks.formInUse()) focusNotes(modal); // unless you're already typing somewhere in the form
  }

  // ─────────────────── Store calls: your main Jira tab ───────────────────
  // The Assets tab posts the store as a "job"; your main Jira tab (the one you used
  // last) takes it, brings itself to the front, and fills the pop-up.
  const onAssetsPage = () => /\/jira\/assets\/object\/\d+/.test(location.pathname);
  const onJsmPage = () =>
    CONFIG.jiraTabPath.test(location.pathname) && !CONFIG.ignoreTabPath.test(location.pathname) && !onAssetsPage();

  const TAB_ID = (() => {
    const make = () => Math.random().toString(36).slice(2);
    try {
      let id = sessionStorage.getItem('tmStoreTabId');
      if (!id) sessionStorage.setItem('tmStoreTabId', (id = make()));
      return id;
    } catch (_) {
      return make();
    }
  })();

  function claimMain() {
    if (onJsmPage() && document.visibilityState === 'visible') GM_setValue('store:' + 'mainTab', { id: TAB_ID, ts: Date.now() });
  }

  // Tampermonkey's "highlight" can switch to this tab (a normal page can't). If that's
  // blocked, a desktop notification appears instead; clicking it switches to the tab.
  function bringToFront(job) {
    try { GM_notification({ highlight: true, silent: true }); } catch (e) { log('highlight failed', e); }
    try { window.focus(); } catch (_) {}
    setTimeout(() => {
      if (document.visibilityState === 'visible') return;
      try {
        GM_notification({
          title: `Store ${job.n} is ready`,
          text: 'Click to switch to Jira and finish the case.',
          highlight: true,
          timeout: 15000,
          onclick: () => { try { window.focus(); } catch (_) {} },
        });
      } catch (_) {}
    }, 1500);
  }

  // A store call handed over between tabs must look exactly like one: a known caller type, a store number
  // of 1 to 5 digits, a short id and a recent time. Anything else is ignored.
  function validJob(j) {
    return !!j && typeof j === 'object' && !Array.isArray(j) &&
      typeof j.id === 'string' && j.id.length > 0 && j.id.length <= 64 &&
      TYPES.includes(j.type) && /^\d{1,5}$/.test(String(j.n)) &&
      typeof j.ts === 'number' && j.ts <= Date.now() + 5000 && Date.now() - j.ts <= 60000 &&
      (j.any === undefined || typeof j.any === 'boolean');
  }

  async function onPending(job) {
    if (!validJob(job) || !onJsmPage()) return;
    job = { id: job.id, type: job.type, n: String(job.n), ts: job.ts, any: !!job.any }; // only the expected fields
    // Your main tab takes it. If that tab didn't answer (closed), job.any lets any
    // open Service Management tab take it instead.
    const main = GM_getValue('store:' + 'mainTab');
    if (main && main.id !== TAB_ID && !job.any) return;
    if (GM_getValue('store:' + 'ack') !== job.id) {
      GM_setValue('store:' + 'ack', job.id); // tells the Assets tab a Jira tab has it
      if (CONFIG.autoSwitch && document.visibilityState !== 'visible') bringToFront(job);
    }
    if (document.visibilityState !== 'visible') return; // runs once the tab is in front
    const cur = GM_getValue('store:' + 'pending');
    if (!cur || cur.id !== job.id) return;
    GM_deleteValue('store:' + 'pending');
    try {
      await runJob(job);
    } catch (err) {
      toast(err.message, 'error', 10000);
    }
  }

  GM_addValueChangeListener('store:' + 'pending', (name, oldV, newV, remote) => {
    if (remote && newV) onPending(newV);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const job = GM_getValue('store:' + 'pending');
    if (job && GM_getValue('store:' + 'ack') === job.id) onPending(job); // a call waiting for this tab
    claimMain();
    if (job && GM_getValue('store:' + 'ack') !== job.id) onPending(job);
  });
  window.addEventListener('focus', claimMain);
  claimMain();
  onPending(GM_getValue('store:' + 'pending'));

  // ───────────────────── Store calls: the Assets tab ─────────────────────
  // The Assets URL has the object's ID, so ask the API for its name ("Site 123");
  // fall back to reading the page.
  async function readStoreNumber() {
    const m = location.pathname.match(/\/jira\/assets\/object\/(\d+)/);
    if (CONFIG.useApi && m) {
      try {
        const n = await apiSiteNumber(m[1]);
        if (n) return n;
      } catch (e) {
        log('site lookup failed', e);
      }
    }
    return waitFor(() => {
      const parts = [document.title];
      document.querySelectorAll('h1, h2, [data-testid*="title"], [role="main"], main').forEach((e) => parts.push(e.textContent));
      return siteNumberFromText(parts.join('\n'));
    }, 20000, 400);
  }

  // Hand the store to your main Service Management tab. If it doesn't answer (e.g. it
  // was closed), any open Service Management tab may take it. No new tabs are opened.
  async function sendJob(type, n) {
    const job = { id: `${Date.now()}:${Math.random().toString(36).slice(2, 10)}`, type, n: String(n), ts: Date.now() };
    if (!validJob(job)) return toast(`That doesn’t look like a store call (${type} ${n}).`, 'error');
    const answered = () => GM_getValue('store:' + 'ack') === job.id;
    GM_deleteValue('store:' + 'ack');
    GM_setValue('store:' + 'pending', job);
    if (!(await waitFor(answered, 2500, 100))) {
      GM_setValue('store:' + 'pending', { ...job, any: true });
      if (!(await waitFor(answered, 5000, 100))) {
        toast('No Jira tab answered. Open Jira in a tab and click "New case" again.', 'error', 10000);
        return;
      }
    }
    if (CONFIG.closeAssetsTab) setTimeout(() => { try { window.close(); } catch (_) {} }, 700);
  }

  let banner = null;
  let bannerUrl = '';
  const removeBanner = () => { if (banner) banner.remove(); banner = null; };

  async function showBanner() {
    const n = await readStoreNumber();
    if (!n || !onAssetsPage()) return;

    const key = 'store:opened:' + location.pathname; // send once per Assets page
    const recentlySent = () => Date.now() - GM_getValue(key, 0) <= CONFIG.reopenGuardSec * 1000;
    let sentAs = null;
    let timer = null;

    const send = (type) => {
      clearInterval(timer);
      GM_setValue(key, Date.now());
      sendJob(type, n);
      sentAs = type;
      render();
    };

    function render(countdown) {
      removeBanner();
      const btnStyle = (primary) => ({
        padding: '6px 10px', border: 'none', borderRadius: '5px', cursor: 'pointer', font: 'inherit',
        background: primary ? '#00875a' : '#42526e', color: '#fff',
      });
      // After sending, offer the other types in case it was the restaurant or Truck Care.
      const buttons = TYPES.filter((t) => t !== sentAs).map((t) => {
        const b = el('button', {
          type: 'button',
          text: sentAs ? `Redo as ${t}` : t === CONFIG.defaultType ? `New case: ${t}` : t,
          style: btnStyle(!sentAs && t === CONFIG.defaultType),
        });
        b.addEventListener('click', () => send(t));
        return b;
      });
      const close = el('button', { type: 'button', text: '✕', style: { ...btnStyle(false), background: 'transparent' } });
      close.addEventListener('click', () => { clearInterval(timer); removeBanner(); });

      const status = sentAs ? `📞 Store ${n}: sent to your Jira tab as ${sentAs}. Wrong caller?`
        : countdown ? `📞 Store ${n}: sending to Jira as ${CONFIG.defaultType} in ${countdown}s…`
          : `📞 Store ${n}: open a case?`;
      banner = el('div', {
        style: {
          position: 'fixed', top: '70px', right: '20px', zIndex: 2147483647, padding: '12px 14px',
          background: '#172b4d', color: '#fff', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,.4)',
          font: `600 13px ${FONT}`, display: 'flex', flexDirection: 'column', gap: '8px',
        },
      }, [el('div', { text: status }), el('div', { style: { display: 'flex', gap: '6px' } }, [...buttons, close])]);
      document.body.appendChild(banner);
    }

    const delay = Math.max(0, Number(CONFIG.autoStartDelaySec) || 0);
    if (!hooks.pushOn() || recentlySent()) return render(); // Webex call push off: wait for a click
    if (!delay) return send(CONFIG.defaultType);
    let left = delay;
    render(left);
    timer = setInterval(() => (--left <= 0 ? send(CONFIG.defaultType) : render(left)), 1000);
  }

  // ─────────────────────────────── Start ───────────────────────────────
  // The Assets page banner. Jira is a single-page app, so this runs whenever the page changes (the call
  // handler's page watcher calls it) instead of on a timer.
  function checkPage() {
    if (onAssetsPage()) {
      if (bannerUrl !== location.href) { bannerUrl = location.href; showBanner(); }
    } else if (bannerUrl) { bannerUrl = ''; removeBanner(); }
  }
  window.addEventListener('popstate', checkPage);

  // What the side panel's Store call section uses.
  return {
    parseStoreText,
    typeInto,
    retypeLast, // the Team default types its last letter again when no search went out (6.5)
    checkPage,
    callActive: () => callRunning,
    prefetch,
    isBusy: () => busy,
    concepts,
    // The concept a caller type gets by default (used when the form's Facility doesn't say).
    async defaultConcept(type, n) {
      const list = await concepts(n);
      const picked = pickFacility(type, list.map((c) => c.label));
      return list.find((c) => c.label === picked[0]) || null;
    },
    // What the form's Facility field shows right now.
    currentFacility() {
      const modal = findModal();
      return modal ? facilityField(modal).value() : '';
    },
    // Picking a concept in the side panel: Reporter = that concept's caller account, Facility = it.
    async selectConcept(n, c) {
      if (busy) await waitFor(() => !busy, 30000, 100); // let a running fill finish first
      const modal = findModal();
      if (!modal) return toast('Open the create form first.', 'error');
      await fillForm(modal, c.type, n, { reporter: true, facility: c.label });
    },
  };
  }


  // The active note / reply box (where the cursor goes after a store fill).
  function activeReplyBox() {
    const box = document.getElementById(REPLY_ID);
    if (!box) return null;
    return box.querySelector(isInternal(box) ? 'textarea.bk-n-text' : 'textarea:not(.bk-n-text)');
  }

  let Store = null;
  // Everything waits until the page is ready.
  function start() {
  try {
    Store = storeCalls(CONFIG.STORE, {
      createDialog,
      whenFormReady,
      whenDefaultsDone,
      formInUse: () => lastInput > formOpenedAt + 50, // you've clicked or typed in it since it opened
      preloading: () => preloading,
      toast: pageToast,
      replyBox: activeReplyBox,
      setReporterAccount,
      pushOn,
      facilityOn,
      showProfile: (user) => selectUser(user, { setReporter: false }),
      onStoreFilled,
      lockFields,
      setStoreFilling(on) {
        storeFilling = !!on;

      },
    });
  } catch (err) {
    console.error('[Call_Handler] Store calls could not start', err);
  }

  pageWatcher.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', queueTick); // a smaller or bigger window: the panel is fitted again (6.8)
  announceToPlugins(); // once more, for plugins that started after the Call Handler

  // Warm up the lookups in the background, so the first search and profile come back faster.
  const warm = () => {
    getSchemas().then(({ found }) => Promise.all(found.map(getSearchAttributes))).catch(() => {});
    cached(`gt|${CONFIG.GLOBAL_TICKETS_FILTER}`, fetchGlobalTickets, 60000).catch(() => {}); // Global Tickets ready to show
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(warm);
  setTimeout(preloadCreate, CONFIG.PRELOAD.startAfterMs); // "Preload create form", when it's on

  tick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

// ═══════════════════════ PLUGIN: Plugin-Dropdown-Close 1.5.0 ═══════════════════════
// Built in from Plugin-Dropdown-Close.user.js. It works as the separate script does (its switch or Run button is in Settings).
// Starts: at the start of the page (its @run-at document-start).
(function (window, XMLHttpRequest) {
  const run = () => {
// Plugin-Dropdown-Close 1.5.0 = the TEST build 1.5.3-test made live. Its close (1.5.2-test) passed Blake's test on real Jira, 2026-11-26; the changes since (Create & Close posts no comment, the Both mode) are mock-tested only.
// made the live plugin: it needs the Call Handler (the switch in Settings is in charge, no take-over, no standalone mode).
//  - Every close fills Jira's Resolution field (CONFIG.resolutionFieldId, customfield_11020) with the resolution note
//    (CONFIG.resolutionNote). On the case page (floating button / Alt+Shift+C) it uses the page: Status button >
//    "Resolve this issue" > fills the Resolution box > submits. Create & Close sends the same field with the API close.
//    Both then check the status really reads "Resolved" and say so clearly if it doesn't.
//  - Create & Close only closes the case and sets that field; it posts NO comment, internal or public, whatever the
//    Call Handler's Internal / Reply to customer / Both buttons say. The typed note / reply is sent by the Call Handler
//    when the case is created (Call Handler 6.10 has the three buttons); the close waits for it, then closes.
//    The floating button and Alt+Shift+C still post the note as a comment first.
// Call Handler plugin, built on Plugin-Template 1.2.0 (needs the Call Handler 5.9+).
//  - The file name, @name and PLUGIN.name are all "Plugin-Dropdown-Close"; they must match and never change
//    between versions. Settings shows it as "Dropdown Close".
//  - start() turns everything on, stop() takes it all away again.
//  - The Reply to customer / Internal note box (and its images) belongs to the Call Handler, which also sends
//    it. Create & Close waits for those comments to land on the new case, then closes it, so nothing is
//    posted to a case that's already closed.
//  - Unlike the template, this runs at document-start: the hook that catches the new case's key has to be in
//    place before Jira's own code makes its first requests.

(function () {
  'use strict';

  const PLUGIN = {
    name: 'Plugin-Dropdown-Close', // Plugin-"Plugin-Name": same as @name and the file name
    version: '1.5.0',
    about: 'Create & Close menu (Standard / Password reset / Call transferred) and a Close case button, with the resolution note', // shown under its switch in Settings
  };
  const RUN_WITHOUT_CALL_HANDLER = false; // true = also run when the Call Handler isn't installed

  // ───────────────────────── CONFIG ─────────────────────────
  const CONFIG = {
    // Transition names to try, in priority order. Matches the transition name
    // OR the status it moves the issue to (case-insensitive).
    transitionNames: ['Close', 'Closed', 'Close Issue', 'Resolve', 'Resolved', 'Resolve Issue', 'Done', 'Complete', 'Completed'],

    // Resolution to set, if the transition screen asks for one. '' = skip.
    resolution: 'Done',

    // The resolution note Jira requires when a case is closed. Used by the floating button, the hotkey and
    // every Create & Close option that has no comment of its own. Change the text here. '' = none (logged).
    resolutionNote: 'Issue Resolved. Closing case.',

    // Jira's Resolution text box on the "Resolve this issue" screen. The close fills it with the note above.
    resolutionFieldId: 'customfield_11020',

    // On the case page the close goes through the page: Status button > this option > Resolution box > submit.
    // The transition name from Jira's API is looked for first; this is the fallback text in the list.
    pageTransitionText: 'Resolve this issue',

    // Longest wait (ms) for each part of the page (the status list, the Resolve screen, its submit button).
    pageWaitMs: 10000,

    // Longest wait (ms) after submitting for the case to read the new status.
    statusWaitMs: 15000,

    // Retries (1 s apart) when Jira isn't ready to close an existing case yet (floating button / hotkey).
    closeRetries: 2,

    // Options in the "Create & Close" dropdown. Each one creates the case, assigns it to you (if
    // assignOnCreateClose), adds its close comment ('' = the resolution note above), then closes the case.
    // Add more entries to get more options.
    closeOptions: [
      { label: 'Standard close', comment: '' },
      {
        label: 'Password reset',
        comment: 'AD and OKTA account confirmed correct > Password reset performed and user prompted for reset > Resolving case.',
      },
      {
        label: 'Call transferred',
        comment: 'Call transferred to correct team > Closing case.',
      },
    ],

    // "Create & Close" assigns the case to you before closing it.
    assignOnCreateClose: true,

    // Longest wait (ms) for the Call Handler's reply / internal note to reach the new case before closing it.
    waitForCommentsMs: 15000,

    // true = confirm() dialog before closing an existing case.
    confirm: false,

    // Reload the page after closing an existing case.
    reloadAfter: true,

    // Alt+Shift+C closes the case you're viewing.
    hotkey: true,

    // Only needed if Jira lives under a context path, e.g. '/jira'
    contextPath: '',

    // Retries if Jira isn't ready to update a just-created case yet.
    createRetries: 4,
  };
  // ──────────────────────────────────────────────────────────

  const log = (...a) => console.log(`[${PLUGIN.name}]`, ...a);
  const warn = (...a) => console.warn(`[${PLUGIN.name}]`, ...a);

  let active = false;
  let timers = [];
  let stopForm = null;

  // ── What the plugin does ──
  function start() {
    if (active) return;
    active = true;
    getMyAccountId().catch(() => {}); // look it up now, so Create & Close doesn't wait for it
    stopForm = onForm((state, form) => { if (state === 'ready') watchFooter(form); else unwatchFooter(); });
    timers.push(setInterval(updateCloseButton, 1000)); // Jira is a single-page app: follow the URL
    updateCloseButton();
  }

  // ── Undo everything start() did ──
  function stop() {
    if (!active) return;
    active = false;
    timers.forEach(clearInterval);
    timers = [];
    if (stopForm) { stopForm(); stopForm = null; }
    unwatchFooter();
    disarm();
    if (btn) { btn.remove(); btn = null; lastKey = undefined; }
  }

  // ───────────────────────── Jira requests ─────────────────────────
  const API = location.origin + CONFIG.contextPath + '/rest/api/2';
  const KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The page's fetch as it was before the hook below: this plugin's own requests skip its hook.
  const nativeFetch = window.fetch;

  async function jira(path, options = {}) {
    const res = await nativeFetch.call(window, API + path, {
      credentials: 'same-origin',
      ...options,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
    });
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = (j.errorMessages || []).join('; ') || JSON.stringify(j.errors || j);
      } catch (_) {}
      const e = new Error(`HTTP ${res.status} ${detail}`.trim());
      e.status = res.status;
      throw e;
    }
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  async function withRetry(fn, retries) {
    for (let i = 0; ; i++) {
      try {
        return await fn();
      } catch (err) {
        if (err.noMatch || i >= retries) throw err;
        await sleep(1000);
      }
    }
  }

  // Your own account ID (looked up once).
  let myIdPromise = null;
  function getMyAccountId() {
    if (!myIdPromise) {
      myIdPromise = jira('/myself')
        .then((me) => {
          if (!me || !me.accountId) throw new Error('Could not read your account ID');
          return me.accountId;
        })
        .catch((e) => { myIdPromise = null; throw e; });
    }
    return myIdPromise;
  }

  const setAssignee = (key, accountId) =>
    jira(`/issue/${key}/assignee`, { method: 'PUT', body: JSON.stringify({ accountId }) });

  function pickTransition(transitions, names) {
    for (const wanted of names) {
      const w = wanted.toLowerCase();
      const hit = transitions.find((t) => t.name.toLowerCase() === w || (t.to && t.to.name.toLowerCase() === w));
      if (hit) return hit;
    }
    return null;
  }

  // Runs the first matching transition with Jira's Resolution field (CONFIG.resolutionFieldId) filled with the
  // note, and checks the case really reached the new status. Returns the transition used. onPage = the case is
  // open on screen: the close goes through the page (Status button > Resolve screen); otherwise through the API.
  // Floating button / hotkey (noComment unset): the note is posted as a comment first (through the API close it
  // goes in the transition instead when that screen has a Comment field); if it can't be added the close stops
  // with an error. noComment = true (Create & Close): NO comment is posted; the case is only closed with the
  // Resolution field filled (the returned transition has noteSet = false when the screen had no such field).
  async function closeIssue(key, comment, retries, onPage, noComment) {
    const note = String(comment || CONFIG.resolutionNote || '').trim();
    if (!note) warn(`${key}: CONFIG.resolutionNote is empty, so this case is closed without a note.`);
    const fieldId = CONFIG.resolutionFieldId;
    let commented = false;
    return withRetry(async () => {
      const data = await jira(`/issue/${key}/transitions?expand=transitions.fields`);
      const transitions = (data && data.transitions) || [];
      if (!transitions.length) throw new Error('No transitions available yet');
      // Resolve comes first (the case should end in Resolved), then the usual names.
      const t = pickTransition(transitions, [CONFIG.pageTransitionText, 'Resolved', ...CONFIG.transitionNames].filter(Boolean));
      if (!t) {
        const list = transitions.map((x) => `"${x.name}" → ${x.to ? x.to.name : '?'}`).join('\n');
        const e = new Error(`No matching transition for ${key}. Available:\n${list}\n\nEdit CONFIG.transitionNames.`);
        e.noMatch = true;
        throw e;
      }
      const fields = t.fields || {};
      const body = { transition: { id: t.id } };
      // Only send resolution if this transition's screen actually has that field
      if (CONFIG.resolution && fields.resolution) body.fields = { resolution: { name: CONFIG.resolution } };
      // Jira's Resolution text box gets the note (only when this transition's screen has it, or Jira refuses).
      if (note && fieldId && fields[fieldId]) body.fields = { ...(body.fields || {}), [fieldId]: note };
      // Another required field on the close screen can't be filled here: say so now, before posting any comment.
      const need = Object.entries(fields)
        .filter(([id, f]) => f && f.required && id !== 'resolution' && id !== 'comment' && !(note && id === fieldId))
        .map(([id, f]) => f.name || id);
      if (need.length) {
        const e = new Error(`the close screen also needs: ${need.join(', ')}`);
        e.noMatch = true; // retrying can't help
        warn(`${key}: not closed, ${e.message}.`);
        throw e;
      }
      const target = (t.to && t.to.name) || 'Resolved';
      // Already there on the page: stop before the reply, so the customer doesn't get it twice.
      if (onPage && low(statusNow()) === low(target)) {
        const e = new Error(`${key} is already "${target}", so nothing was posted`);
        e.noMatch = true;
        throw e;
      }
      let how = 'no note';
      if (noComment) {
        // Create & Close: the close posts NO comment, internal or public, whatever the Call Handler's note
        // buttons say. The note goes only in Jira's Resolution field (body.fields above); the typed internal note /
        // reply is sent by the Call Handler itself when the case is created.
        if (fields.comment && fields.comment.required) { // Jira would refuse the close: say so now instead of retrying
          const e = new Error('the close screen requires a Comment, which Create & Close no longer posts');
          e.noMatch = true;
          warn(`${key}: not closed, ${e.message}.`);
          throw e;
        }
        t.noteSet = !!(note && fieldId && fields[fieldId]); // read by handleCreated: said in the toast when it is false
        how = t.noteSet ? 'Resolution field only, no comment' : 'no comment';
        if (note && !t.noteSet) warn(`${key}: this close screen has no ${fieldId}, so the resolution note could not be set (and no comment is posted).`);
      } else if (note && fields.comment && !onPage) {
        body.update = { comment: [{ add: { body: note } }] }; // on the close screen
        how = 'note on the close screen';
      } else if (note) {
        if (!commented) {
          try {
            await jira(`/issue/${key}/comment`, { method: 'POST', body: JSON.stringify({ body: note }) });
          } catch (e) { // never close without the note
            warn(`${key}: the resolution note could not be added, so the case was NOT closed:`, e.message);
            e.message = `resolution note not added (${e.message})`;
            throw e;
          }
          commented = true;
        }
        how = 'note posted as a comment';
      }
      if (onPage) {
        try {
          await resolveOnPage(t, target, note);
          log(`${key} is now "${target}" via "${t.name}" on the page: ${how}${note ? `, Resolution box filled ("${note}")` : ''}.`);
          return t;
        } catch (e) {
          if (!e.noPage) {
            e.noMatch = true; // never click through the page a second time
            warn(`${key}: NOT closed on the page:`, e.message);
            throw e;
          }
          log(`${key}: ${e.message}, so it is closed through the API instead.`);
        }
      }
      try {
        await jira(`/issue/${key}/transitions`, { method: 'POST', body: JSON.stringify(body) });
      } catch (e) {
        if (note && fieldId && !fields[fieldId]) e.message += ` (Jira's list for this close screen has no ${fieldId}: check CONFIG.resolutionFieldId)`;
        warn(`${key}: close via "${t.name}" failed (${how}):`, e.message);
        throw e;
      }
      await confirmStatus(key, target);
      log(`${key} is now "${target}" via "${t.name}": ${how}${fields[fieldId] && note ? ', Resolution field filled' : ''}${note ? ` ("${note}")` : ''}.`);
      return t;
    }, retries).catch((e) => {
      // The reply went out but the case isn't closed: say so, so it isn't sent again by mistake.
      if (commented) e.message += '. The note was already sent as a reply: check the case before closing it again';
      throw e;
    });
  }

  // After an API close: reads the case's status until it is the target, or says clearly that it isn't.
  async function confirmStatus(key, target) {
    const until = Date.now() + CONFIG.statusWaitMs;
    let now = '';
    for (;;) {
      try {
        const d = await jira(`/issue/${key}?fields=status`);
        now = (d && d.fields && d.fields.status && d.fields.status.name) || now;
      } catch (_) { /* read again */ }
      if (low(now) === low(target)) return;
      if (Date.now() > until) {
        const e = new Error(`Jira took the close, but ${key} still reads "${now || '?'}", not "${target}"`);
        e.noMatch = true; // closing again can't help
        warn(`${key}: ${e.message}.`);
        throw e;
      }
      await sleep(700);
    }
  }

  // ───────────────────────── Closing through the page ─────────────────────────
  // Only Jira's stable hooks (data-testid, role, id, aria-label, visible text), never its generated class names.
  const STATUS_BTN = '[data-testid="issue-field-status.ui.status-view.status-button.status-button"]';
  const TRANSITION_IN_LIST = '[data-testid="issue-field-status.ui.status-view.transition"]';
  const low = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
  const pageError = (msg) => { const e = new Error(msg); e.noMatch = true; return e; }; // no retry: the page has moved on

  // The page plus any same-origin frames (an older-style Jira screen can open in one).
  function pageDocs() {
    const out = [document];
    for (const f of document.querySelectorAll('iframe')) {
      try { if (f.contentDocument) out.push(f.contentDocument); } catch (_) { /* another site's frame */ }
    }
    return out;
  }

  // Looks every 150 ms until find(doc) returns something in the page or a frame; an error after ms.
  async function waitFor(find, ms, what) {
    const until = Date.now() + ms;
    for (;;) {
      for (const d of pageDocs()) { const hit = find(d); if (hit) return hit; }
      if (Date.now() > until) throw pageError(`${what} didn't appear within ${Math.round(ms / 1000)} s`);
      await sleep(150);
    }
  }

  // The case's Status button ("Status: Waiting for support"), and the status it shows.
  const statusButton = (d) =>
    [...d.querySelectorAll(STATUS_BTN)].find(shown) || [...d.querySelectorAll('button[aria-label^="Status:"]')].find(shown) || null;
  const statusOf = (b) => {
    const a = (b && b.getAttribute('aria-label')) || '';
    return /^status:/i.test(a) ? a.replace(/^status:\s*/i, '').trim() : String((b && b.textContent) || '').trim();
  };
  const statusNow = () => statusOf(statusButton(document));

  // Fills a textarea the way typing does, so Jira's form takes the text.
  function typeInto(ta, text) {
    const W = ta.ownerDocument.defaultView || window;
    ta.focus();
    Object.getOwnPropertyDescriptor(W.HTMLTextAreaElement.prototype, 'value').set.call(ta, text);
    ta.dispatchEvent(new W.Event('input', { bubbles: true }));
    ta.dispatchEvent(new W.Event('change', { bubbles: true }));
  }

  // The Resolve screen's form (or dialog) around the Resolution box.
  const screenOf = (ta) => ta.form || ta.closest('[role="dialog"], form') || ta.parentElement || ta.ownerDocument;

  // The Resolve screen's submit button: Jira's old-style id, then the form's submit, then a button named like the transition.
  function findSubmit(ta, names) {
    const usable = (b) => shown(b) && !b.disabled && !/cancel/i.test(b.value || b.textContent || '');
    const byId = ta.ownerDocument.getElementById('issue-workflow-transition-submit');
    if (usable(byId)) return byId;
    const scope = screenOf(ta);
    const submit = [...scope.querySelectorAll('input[type="submit"], button[type="submit"]')].find(usable);
    if (submit) return submit;
    const box = ta.closest('[role="dialog"]') || scope;
    return [...box.querySelectorAll('button, input[type="button"]')]
      .find((b) => usable(b) && names.some((n) => low(b.value || b.textContent).startsWith(n))) || null;
  }

  // A message Jira shows on the Resolve screen after submit (e.g. a required field), or ''.
  function screenError(ta) {
    if (!ta.isConnected) return '';
    const e = [...screenOf(ta).querySelectorAll('.error, [role="alert"]')].find((x) => shown(x) && low(x.textContent));
    return e ? String(e.textContent).replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  }

  // Status button > the transition in its list > fill the Resolution box > submit > wait for the new status.
  // An error with noPage = the case's Status button isn't on this page (the caller closes through the API).
  async function resolveOnPage(t, target, note) {
    const ms = CONFIG.pageWaitMs;
    const fieldId = CONFIG.resolutionFieldId;
    const names = [...new Set([low(t.name), low(CONFIG.pageTransitionText)].filter(Boolean))];

    // 1. The Status button
    let sb;
    try { sb = await waitFor(statusButton, ms, 'the Status button'); } catch (e) { e.noPage = true; throw e; }
    const before = statusOf(sb);
    if (low(before) === low(target)) return; // already there
    if (sb.getAttribute('aria-expanded') !== 'true') sb.click();

    // 2. "Resolve this issue" in the list (react-select draws it late; its ids are generated, so role + text)
    const option = await waitFor((d) => [...d.querySelectorAll('[role="option"]')].find((o) => {
      if (!shown(o)) return false;
      const label = low((o.querySelector(TRANSITION_IN_LIST) || o).textContent);
      return names.some((n) => label.startsWith(n));
    }), ms, `"${t.name}" in the status list`);
    option.click();

    // 3. The Resolve screen with the Resolution box (or the new status straight away, if it has no screen)
    const step = await waitFor((d) => {
      const ta = fieldId && d.getElementById(fieldId);
      if (ta && ta.tagName === 'TEXTAREA') return ta;
      return d === document && low(statusNow()) === low(target) ? 'done' : null;
    }, ms, `the Resolve screen's Resolution box (#${fieldId})`);
    if (step === 'done') return;
    const ta = step;
    if (!shown(ta)) { // the box may be in Visual mode: switch it to Text so the text sticks
      const group = ta.closest('.field-group') || (ta.parentElement && ta.parentElement.parentElement);
      const toText = group && group.querySelector('[data-mode="source"] a, [data-mode="source"] button, [data-mode="source"]');
      if (toText) { toText.click(); await sleep(300); }
    }
    if (note) typeInto(ta, note);
    if (note && ta.value !== note) throw pageError('the Resolution box would not take the note');

    // 4. Submit
    const submit = await waitFor(() => findSubmit(ta, [...names, 'resolve']), ms, "the Resolve screen's submit button");
    submit.click();

    // 5. Check the Status button now reads the target ("Resolved")
    const until = Date.now() + CONFIG.statusWaitMs;
    for (;;) {
      await sleep(250);
      if (low(statusNow()) === low(target)) return;
      const err = screenError(ta);
      if (err) throw pageError(`Jira didn't take the Resolve screen: ${err}`);
      if (Date.now() > until) {
        throw pageError(`submitted, but the status still reads "${statusNow() || before}", not "${target}"${ta.isConnected ? ' (the Resolve screen is still open)' : ''}`);
      }
    }
  }

  // ───────────────────────── Close the case you're viewing ─────────────────────────
  function getIssueKey() {
    const u = new URL(location.href);
    const selected = u.searchParams.get('selectedIssue');
    if (selected) return selected.toUpperCase();
    const m = u.pathname.match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/i) || u.pathname.match(/\/([A-Z][A-Z0-9_]+-\d+)(?:\/|$)/i);
    return m ? m[1].toUpperCase() : null;
  }

  let closing = false; // one close at a time (the hotkey can be pressed twice)
  async function closeCase() {
    if (closing) return;
    const key = getIssueKey();
    if (!key) return toast('No issue detected on this page.', 'error');
    if (CONFIG.confirm && !window.confirm(`Close ${key}?`)) return;
    closing = true;
    setBusy(true);
    try {
      const t = await closeIssue(key, CONFIG.resolutionNote, CONFIG.closeRetries, true);
      toast(`${key} is now ${(t.to && t.to.name) || 'Resolved'} (via "${t.name}", with the resolution note).`, 'ok');
      if (CONFIG.reloadAfter) setTimeout(() => location.reload(), 1200);
    } catch (err) {
      toast(`Failed to close: ${err.message}`, 'error', 12000);
    } finally {
      closing = false;
      setBusy(false);
    }
  }

  // The floating button: only touched when the case in the URL changes.
  let btn = null;
  let lastKey; // undefined = not drawn yet
  function updateCloseButton() {
    if (!document.body) return;
    const key = getIssueKey();
    if (key === lastKey && btn) return;
    lastKey = key;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      Object.assign(btn.style, {
        position: 'fixed', right: '20px', bottom: '20px', zIndex: 2147483647,
        padding: '10px 16px', background: '#00875a', color: '#fff', border: 'none', borderRadius: '6px',
        font: '600 14px -apple-system, Segoe UI, Roboto, sans-serif', boxShadow: '0 2px 8px rgba(0,0,0,.35)', cursor: 'pointer',
      });
      btn.addEventListener('click', closeCase);
      document.body.appendChild(btn);
    }
    btn.style.display = key ? '' : 'none';
    if (key) btn.textContent = `✔ Close ${key}`;
  }

  function setBusy(busy) {
    if (!btn) return;
    btn.disabled = busy;
    btn.style.opacity = busy ? '0.6' : '1';
    btn.style.cursor = busy ? 'wait' : 'pointer';
  }

  if (CONFIG.hotkey) {
    document.addEventListener('keydown', (e) => {
      if (active && e.altKey && e.shiftKey && e.code === 'KeyC' && getIssueKey()) {
        e.preventDefault();
        closeCase();
      }
    });
  }

  // ───────────────────────── Create & Close ─────────────────────────
  // Armed for 25 s after you pick an option; everything that watches for the new case runs only then.
  const handledKeys = new Set();
  let armed = null; // { option, expect } while waiting for the new case
  let armedTimer = null;
  let programmaticClick = false;

  function arm(option, expect) {
    armed = { option, expect };
    clearTimeout(armedTimer);
    armedTimer = setTimeout(disarm, 25000);
    flagWatch.observe(document.body || document.documentElement, { childList: true, subtree: true });
    document.addEventListener('click', onManualCreate, true);
  }
  function disarm() {
    armed = null;
    clearTimeout(armedTimer);
    flagWatch.disconnect();
    document.removeEventListener('click', onManualCreate, true);
  }

  // Create didn't go through (e.g. a required field was empty) and you then press the plain Create button:
  // that case is left alone.
  function onManualCreate(e) {
    if (programmaticClick) return;
    const form = formElement();
    const create = form && findCreateButton(form);
    if (create && create.contains(e.target)) disarm();
  }

  // What the Call Handler will post on the new case, read from its box when the option is picked (the same
  // way the Call Handler reads it on Create): a comment for the internal note (with its images), one for the
  // customer reply (with its images).
  function callHandlerComments() {
    const box = document.getElementById('tm-jira-reply');
    if (!box) return { count: 0, texts: [] };
    // The Call Handler's box has three modes (6.10): internal, public (reply) or both. The note is sent in internal and both.
    const mode = box.getAttribute('data-mode');
    const internal = mode === 'internal', both = mode === 'both';
    const val = (sel) => { const t = box.querySelector(sel); return t ? t.value.trim() : ''; };
    const reply = val('textarea:not(.bk-n-text)');
    const note = internal || both ? val('textarea.bk-n-text') : '';
    const imgs = box.querySelectorAll('.bk-att-item').length;
    const count = (note || (internal && imgs) ? 1 : 0) + (reply || (!internal && imgs) ? 1 : 0);
    return { count, texts: [note, reply].filter(Boolean) };
  }

  // Waits until the Call Handler's comments are on the case (each text found, and at least that many
  // comments), or CONFIG.waitForCommentsMs passes. true = they're there.
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  async function waitForCallHandler(key, expect) {
    if (!expect.count) return true;
    const texts = expect.texts.map((t) => norm(t).slice(0, 60));
    const until = Date.now() + CONFIG.waitForCommentsMs;
    while (Date.now() < until) {
      await sleep(700);
      try {
        const d = await jira(`/issue/${key}/comment?maxResults=100`);
        const bodies = ((d && d.comments) || []).map((c) => norm(typeof c.body === 'string' ? c.body : JSON.stringify(c.body)));
        if (bodies.length >= expect.count && texts.every((t) => bodies.some((b) => b.includes(t)))) return true;
      } catch (_) { /* the case may not be ready yet */ }
    }
    return false;
  }

  async function handleCreated(key) {
    if (!armed || handledKeys.has(key)) return;
    const { option, expect } = armed;
    handledKeys.add(key);
    if (handledKeys.size > 50) handledKeys.delete(handledKeys.values().next().value);
    disarm();

    // Assigning and waiting for the Call Handler's comments run side by side; closing comes last.
    const problems = [];
    const [assignErr, commentsIn] = await Promise.all([
      CONFIG.assignOnCreateClose
        ? getMyAccountId().then((me) => withRetry(() => setAssignee(key, me), CONFIG.createRetries)).then(() => null, (e) => e)
        : null,
      waitForCallHandler(key, expect),
    ]);
    if (assignErr) problems.push(`couldn't assign to you: ${assignErr.message}`);
    if (!commentsIn) problems.push(`the reply / internal note wasn't confirmed before closing (check the case)`);

    try {
      const t = await closeIssue(key, option.comment, CONFIG.createRetries, false, true); // no comment: Resolution field only
      const done = `${key} created, ${CONFIG.assignOnCreateClose && !assignErr ? 'assigned to you, ' : ''}closed via "${t.name}" (${option.label}).`;
      if (t.noteSet === false) problems.push(`the resolution note wasn't set (the close screen has no ${CONFIG.resolutionFieldId})`);
      if (problems.length) toast(`${done}\nBut: ${problems.join('; ')}`, 'error', 12000);
      else toast(done, 'ok');
    } catch (err) {
      problems.unshift(`auto-close (${option.label}) failed: ${err.message}`);
      toast(`${key} was created, but ${problems.join('; ')}`, 'error', 12000);
    }
  }

  function extractKey(j) {
    if (!j || typeof j !== 'object') return null;
    const candidates = [
      j.key,
      j.issueKey,
      j.issue && j.issue.key,
      j.data && j.data.createIssue && j.data.createIssue.issue && j.data.createIssue.issue.key,
    ];
    return candidates.find((k) => typeof k === 'string' && KEY_RE.test(k)) || null;
  }

  function isCreateRequest(method, url) {
    try {
      const u = new URL(url, location.href);
      return String(method).toUpperCase() === 'POST' && /issue|request/i.test(u.pathname) && !/\/comment/.test(u.pathname);
    } catch (_) {
      return false;
    }
  }

  // Catch the new case's key from Jira's create request (fetch + XHR). Only looks while armed.
  window.fetch = function (input, init) {
    const p = nativeFetch.apply(window, arguments);
    if (armed) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || String(input);
        const method = (init && init.method) || (input && input.method) || 'GET';
        if (isCreateRequest(method, url)) {
          p.then((r) => {
            if (r.ok) r.clone().json().then((j) => { const k = extractKey(j); if (k) handleCreated(k); }).catch(() => {});
          }).catch(() => {});
        }
      } catch (_) { /* never break Jira's request */ }
    }
    return p;
  };

  const xhrOpen = XMLHttpRequest.prototype.open;
  const xhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this._dcReq = { method, url };
    return xhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    const r = this._dcReq;
    if (armed && r && isCreateRequest(r.method, r.url)) {
      this.addEventListener('loadend', () => {
        if (this.status < 200 || this.status >= 300) return;
        try { const k = extractKey(JSON.parse(this.responseText)); if (k) handleCreated(k); } catch (_) {}
      });
    }
    return xhrSend.apply(this, arguments);
  };

  // Backup: Jira's "… created" message links to the new case. Connected only while armed.
  const flagWatch = new MutationObserver((mutations) => {
    if (!armed) return;
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType !== 1) continue;
        const links = node.matches('a[href*="/browse/"]') ? [node] : node.querySelectorAll('a[href*="/browse/"]');
        for (const a of links) {
          const flag = a.closest('[role="alert"], [data-testid*="flag"], [class*="flag" i], [id*="flag" i]');
          if (!flag || !/creat/i.test(flag.textContent || '')) continue;
          const km = a.getAttribute('href').match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/i);
          if (km) handleCreated(km[1].toUpperCase());
        }
      }
    }
  });

  // ───────────────────────── The dropdown in the create form ─────────────────────────
  // Not "tm-jira-create-close": that ID tells the Call Handler a plugin sends the reply itself. Here the
  // Call Handler sends it.
  const DROPDOWN_ID = 'tm-jira-close-menu';
  const TOGGLE_ID = 'tm-jira-close-menu-toggle';

  // The form's own Create button (never ours, never the one in the top bar).
  function findCreateButton(form) {
    const specific = form.querySelector('[data-testid="issue-create.common.ui.footer.create-button"], #create-issue-submit');
    if (specific) return specific;
    return [...form.querySelectorAll('button')].find((b) => !(b.id || '').startsWith('tm-jira-') && b.textContent.trim() === 'Create') || null;
  }

  // Puts the dropdown in front of Create, unless it's already there.
  function placeDropdown(form) {
    const create = findCreateButton(form);
    if (!create) return;
    const existing = document.getElementById(DROPDOWN_ID);
    // Already in front of Create (not necessarily right next to it).
    if (existing && existing.parentElement === create.parentElement && (existing.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    if (existing) existing.remove(); // left in an old footer Jira replaced
    create.parentElement.insertBefore(buildDropdown(create), create);
  }

  // From "ready" until the form closes: place the dropdown, and put it back if Jira redraws the footer
  // (checked at most once per frame).
  let footerWatch = null;
  function watchFooter(form) {
    unwatchFooter();
    if (!form) return;
    placeDropdown(form);
    let queued = false;
    footerWatch = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; if (active && form.isConnected) placeDropdown(form); });
    });
    footerWatch.observe(form, { childList: true, subtree: true });
  }
  function unwatchFooter() {
    if (footerWatch) { footerWatch.disconnect(); footerWatch = null; }
    setMenuOpen(false);
    const dd = document.getElementById(DROPDOWN_ID);
    if (dd) dd.remove();
  }

  // Picking an option: note what the Call Handler will post, arm, and press the real Create button.
  function createAndClose(option) {
    const form = formElement();
    const create = form && findCreateButton(form);
    if (!create) return toast('Could not find the Create button.', 'error');
    arm(option, callHandlerComments());
    programmaticClick = true;
    try { create.click(); } finally { programmaticClick = false; }
  }

  // The toggle is cloned from Create so it matches Jira's styling; the menu opens upward.
  function buildDropdown(create) {
    const wrap = document.createElement('span');
    wrap.id = DROPDOWN_ID;
    Object.assign(wrap.style, { position: 'relative', display: 'inline-flex', marginRight: '8px' });

    const toggle = create.cloneNode(false);
    toggle.removeAttribute('data-testid');
    toggle.id = TOGGLE_ID;
    toggle.type = 'button';
    toggle.disabled = false;
    toggle.textContent = 'Create & Close ▾';
    toggle.setAttribute('aria-haspopup', 'menu');
    toggle.setAttribute('aria-expanded', 'false');
    Object.assign(toggle.style, { background: '#00875a', color: '#fff', cursor: 'pointer' });
    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setMenuOpen(!menuOpen());
    });

    const menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    Object.assign(menu.style, {
      display: 'none', position: 'absolute', bottom: 'calc(100% + 4px)', right: '0', minWidth: '200px', padding: '4px 0',
      background: 'var(--ds-surface-overlay, #fff)', border: '1px solid var(--ds-border, #dcdfe4)', borderRadius: '4px',
      boxShadow: '0 4px 12px rgba(9,30,66,.25)', zIndex: 1000,
    });

    for (const option of CONFIG.closeOptions) {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.textContent = option.label;
      item.title = `Close note: ${option.comment || CONFIG.resolutionNote}`;
      Object.assign(item.style, {
        display: 'block', width: '100%', padding: '8px 12px', textAlign: 'left', whiteSpace: 'nowrap',
        background: 'none', border: 'none', cursor: 'pointer',
        font: '14px -apple-system, Segoe UI, Roboto, sans-serif', color: 'var(--ds-text, #172b4d)',
      });
      item.addEventListener('mouseenter', () => { item.style.background = 'var(--ds-background-neutral-subtle-hovered, #f1f2f4)'; });
      item.addEventListener('mouseleave', () => { item.style.background = 'none'; });
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(false);
        createAndClose(option);
      });
      menu.appendChild(item);
    }

    wrap.append(toggle, menu);
    return wrap;
  }

  // Menu open / closed. The outside-click and Esc listeners exist only while it's open.
  const getMenu = () => document.querySelector(`#${DROPDOWN_ID} [role="menu"]`);
  const menuOpen = () => { const m = getMenu(); return !!m && m.style.display !== 'none'; };
  function onOutside(e) {
    const w = document.getElementById(DROPDOWN_ID);
    if (!w || !w.contains(e.target)) setMenuOpen(false);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation(); // closes the menu, not the create form
    setMenuOpen(false);
  }
  function setMenuOpen(open) {
    const m = getMenu();
    if (m) m.style.display = open ? 'block' : 'none';
    const t = document.getElementById(TOGGLE_ID);
    if (t) t.setAttribute('aria-expanded', String(!!(m && open)));
    const fn = m && open ? 'addEventListener' : 'removeEventListener';
    document[fn]('mousedown', onOutside, true);
    document[fn]('keydown', onEsc, true);
  }

  // ───────────────────────── Messages ─────────────────────────
  function toast(msg, type = 'ok', ms = 4000) {
    if (!document.body) return;
    const el = document.createElement('div');
    el.textContent = msg;
    Object.assign(el.style, {
      position: 'fixed', right: '20px', bottom: '70px', maxWidth: '380px', whiteSpace: 'pre-wrap', zIndex: 2147483647,
      padding: '10px 14px', background: type === 'error' ? '#de350b' : '#00875a', color: '#fff', borderRadius: '6px',
      font: '13px -apple-system, Segoe UI, Roboto, sans-serif', boxShadow: '0 2px 8px rgba(0,0,0,.35)',
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  // ── The create form (from the Call Handler 5.9+; no need to change these) ──
  // formElement(): the create form, or null when it isn't open.
  const formElement = () => document.querySelector('[data-chs-form-root]');
  // onForm(fn): fn(state, form) runs now and whenever the form's stage changes: 'opening' (Jira is building
  // it), 'ready' (the Call Handler's panel and defaults are done; the best time to change the form) or
  // 'closed' (form is null). Returns a function that stops it (call it in stop()).
  function onForm(fn) {
    const r = document.documentElement;
    let last = null;
    const tell = () => {
      const st = (r && r.getAttribute('data-chs-form')) || 'closed';
      if (st === last) return;
      last = st;
      try { fn(st, st === 'closed' ? null : formElement()); } catch (err) { console.warn(`[${PLUGIN.name}]`, err); }
    };
    const mo = new MutationObserver(tell);
    if (r) mo.observe(r, { attributes: true, attributeFilter: ['data-chs-form'] });
    document.addEventListener('callhandler:form', tell);
    tell();
    return () => { mo.disconnect(); document.removeEventListener('callhandler:form', tell); };
  }

  // ── Talking to the Call Handler (from Plugin-Template 1.2.0; no need to change anything below) ──
  // Two ways, so it connects however Tampermonkey runs each script and whichever loads first:
  // this plugin's details on the page's <html> element plus a "callhandler:register" event; the Call Handler
  // answers with data-chs-state-<name> = on / off on <html> plus a "callhandler:state" event (JSON text).
  // <name> is the plugin's name without its "Plugin-" (or older "CHS-") prefix, e.g. "dropdown-close".
  let hostSeen = false;
  const SLUG = PLUGIN.name.replace(/^(Plugin|CHS)-/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const MARK = `data-chs-plugin-${SLUG}`;
  const STATE = `data-chs-state-${SLUG}`;
  const read = (e) => { try { return typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail; } catch (_) { return null; } };
  const apply = (on) => { hostSeen = true; if (on) start(); else stop(); };

  function register() {
    const r = document.documentElement;
    if (r && r.getAttribute(MARK) !== JSON.stringify(PLUGIN)) r.setAttribute(MARK, JSON.stringify(PLUGIN));
    document.dispatchEvent(new CustomEvent('callhandler:register', { detail: JSON.stringify(PLUGIN) }));
  }
  function watchRoot(r) {
    register();
    const st = r.getAttribute(STATE);
    if (st) apply(st === 'on');
    new MutationObserver(() => {
      const v = r.getAttribute(STATE);
      if (v) apply(v === 'on');
      if (!r.hasAttribute(MARK)) register();
    }).observe(r, { attributes: true, attributeFilter: [STATE, MARK] });
  }

  document.addEventListener('callhandler:state', (e) => { // on page load, and whenever the switch changes
    const d = read(e);
    if (d && d.name === PLUGIN.name) apply(d.enabled === true);
  });
  document.addEventListener('callhandler:ready', register); // the Call Handler started after this script
  if (document.documentElement) watchRoot(document.documentElement);
  else new MutationObserver((_m, o) => { if (document.documentElement) { o.disconnect(); watchRoot(document.documentElement); } })
    .observe(document, { childList: true });
  setTimeout(() => {
    const hostThere = document.documentElement && document.documentElement.hasAttribute('data-chs-host');
    if (!hostSeen && !hostThere && RUN_WITHOUT_CALL_HANDLER) start();
  }, 5000);

})();
  };
  run();
})((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window,
   ((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window).XMLHttpRequest);

// ═══════════════════════ PLUGIN: Plugin-Field-Lock 1.4.0 ═══════════════════════
// Built in from Plugin-Field-Lock.user.js. It works as the separate script does (its switch or Run button is in Settings).
// Starts: once the page has loaded (its @run-at document-idle).
(function (window, XMLHttpRequest) {
  const run = () => {
// How it works
//  - In the Call Handler's Settings, under Plugins, Field Lock has a Run button instead of an on/off switch
//    (Call Handler 4.4 or later; 5.9 or later for the create-form signal it waits on).
//  - Run opens the create form if it isn't open. Field Lock waits until the Call Handler says the form is
//    ready (its panel and defaults, Team too, are done), then opens Jira's own "Configure fields" (••• menu on
//    the form), sets "Show fields" to Custom fields, ticks the fields on the list, unticks the rest, and closes
//    it again. Jira remembers this for the user, so each person only needs to run it once (and again if their
//    fields get changed).
//  - While it's changing the form it tells the Call Handler to wait (data-chs-busy on <html>), so store
//    calls don't start in the middle.
//  - Nothing runs in the background: no page watching or timers until Run is clicked.

(function () {
  'use strict';

  // ---------------- CONFIG ----------------
  const CONFIG = {
    // Fields to show, with names exactly as in Jira's "Configure fields" list. Every other field is turned off.
    // (Summary is always on in Jira.) Facility is on so store calls can fill it in.
    SHOW: ['Summary', 'Reporter', 'Description', 'Facility', 'Attachment', 'Team', 'Linked work items', 'Assignee'],
    // The "Show fields" dropdown at the top of "Configure fields", and the choice that makes the ticks count
    // (on "All fields" every field shows, whatever is ticked).
    MODE_INPUT: '#issue-create-configure-select-field',
    MODE_CUSTOM: 'Custom fields',
    // Longest wait for the Call Handler to finish setting up the form before Field Lock goes ahead anyway.
    READY_MAX_MS: 15000,
  };
  // ----------------------------------------

  const PLUGIN = {
    name: 'Plugin-Field-Lock', // Plugin-"Plugin-Name": same as @name and the file name
    version: '1.4.0',
    about: 'Sets the create form’s fields to the team’s list', // shown under its name in Settings
    run: true, // click and run: a Run button in Settings instead of an on/off switch (Call Handler 4.4+)
  };

  const norm = (s) => String(s || '').replace(/[’‘]/g, "'").replace(/\*/g, ' ').replace(/\(?\brequired\b\)?/gi, ' ')
    .replace(/what's this\??/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const SHOW = new Set(CONFIG.SHOW.map(norm));
  const BOX = 'input[type="checkbox"], [role="checkbox"]';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, ms = 3000, every = 50) {
    const end = Date.now() + ms;
    for (;;) {
      const v = fn();
      if (v || Date.now() >= end) return v || null;
      await sleep(every);
    }
  }
  const visible = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
  const click = (el) => { for (const t of ['mousedown', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })); };
  // The Call Handler's own parts on the form (its ids start bk-ch / tm-jira): never treated as Jira's.
  const ours = (el) => !!el.closest('[id^="bk-ch"], [id^="tm-jira"]');

  // ---------- Telling the Call Handler to wait while the form is being changed ----------
  let busyCount = 0;
  function busy(on) {
    busyCount = Math.max(0, busyCount + (on ? 1 : -1));
    const r = document.documentElement;
    if (busyCount) r.setAttribute('data-chs-busy', 'field-lock'); else if (r.getAttribute('data-chs-busy') === 'field-lock') r.removeAttribute('data-chs-busy');
  }

  // ---------- Jira's "Configure fields" ----------
  const configureItem = () => {
    for (const b of document.querySelectorAll('[role="menuitem"], button')) if (norm(b.textContent) === 'configure fields' && visible(b)) return b;
    return null;
  };

  async function openConfigure(form) {
    let item = configureItem();
    if (item) return item;
    // The form's ••• menu: a header button labelled "more" / "actions" / "options". Buttons labelled "more"
    // are tried first, so the right one is normally the first and only one opened.
    const label = (b) => `${b.getAttribute('aria-label') || ''} ${b.title || ''} ${b.textContent || ''}`.trim();
    const candidates = [...form.querySelectorAll('button')].filter((b) => !ours(b) && norm(b.textContent) !== 'more fields' &&
      /more|action|option|setting|•••|…|\.\.\./i.test(label(b)) && visible(b));
    candidates.sort((a, b) => /more/i.test(b.getAttribute('aria-label') || '') - /more/i.test(a.getAttribute('aria-label') || ''));
    for (const b of candidates.slice(0, 4)) {
      click(b);
      item = await waitFor(configureItem, 1500);
      if (item) return item;
      click(b); // not this one: close it again
      await sleep(100);
    }
    return null;
  }

  // Opens "Configure fields". Returns '' or what went wrong.
  async function openList(form) {
    const item = await openConfigure(form);
    if (!item) return 'couldn’t find “Configure fields” on the form';
    click(item);
    return (await waitFor(() => modeInput() || findPanel(), 3000)) ? '' : 'the “Configure fields” list didn’t open';
  }

  // The panel: the area holding the field checkboxes (found by the "Reporter" or "Summary" checkbox in it).
  function findPanel() {
    let rep = null;
    for (const b of document.querySelectorAll(BOX)) {
      const n = norm(boxLabel(b));
      if ((n === 'reporter' || n === 'summary') && visible(b)) { rep = b; break; }
    }
    if (!rep) return null;
    let el = rep.parentElement;
    while (el && el !== document.body && el.querySelectorAll(BOX).length < 5) el = el.parentElement;
    return el && el !== document.body ? el : null;
  }

  function boxLabel(b) {
    const lab = b.closest('label') || (b.id && document.querySelector(`label[for="${CSS.escape(b.id)}"]`));
    if (lab) return lab.textContent;
    const by = b.getAttribute('aria-labelledby');
    if (by) return by.split(/\s+/).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ');
    return b.getAttribute('aria-label') || (b.parentElement && b.parentElement.textContent) || '';
  }
  const isOn = (b) => (b.matches('input') ? b.checked : b.getAttribute('aria-checked') === 'true');
  const isLocked = (b) => b.disabled || b.getAttribute('aria-disabled') === 'true';
  const fieldBoxes = (panel) => [...panel.querySelectorAll(BOX)];
  // The field list, once its boxes can be changed (on All fields they're greyed out or not there).
  const editablePanel = () => { const p = findPanel(); return p && fieldBoxes(p).some((b) => !isLocked(b)) ? p : null; };

  // ---------- "Show fields": All fields / Custom fields ----------
  // A Jira dropdown (react-select): its current choice is the element its input's aria-describedby points to.
  const modeInput = () => document.querySelector(CONFIG.MODE_INPUT);
  function modeValue(input) {
    const v = document.getElementById(input.getAttribute('aria-describedby') || '');
    return norm(v ? v.textContent : '');
  }

  // Puts "Show fields" on Custom fields. Returns { problem, switched }.
  async function setCustom() {
    const want = norm(CONFIG.MODE_CUSTOM);
    const input = modeInput();
    if (!input) { log('no Show fields dropdown on this form'); return { problem: '', switched: false }; }
    if (modeValue(input) === want) return { problem: '', switched: false };
    log(`Show fields is "${modeValue(input)}": switching to ${CONFIG.MODE_CUSTOM}`);
    const option = () => {
      for (const o of document.querySelectorAll('[role="option"], [id^="react-select-"][id*="-option-"]')) if (norm(o.textContent) === want && visible(o)) return o;
      return null;
    };
    const control = input.closest('[class*="-control"]') || input.parentElement;
    control.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); // opens the list
    input.focus();
    let opt = await waitFor(option, 1500);
    if (!opt) { // not open yet: the down arrow opens it too
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, which: 40, bubbles: true, cancelable: true }));
      opt = await waitFor(option, 1500);
    }
    if (!opt) return { problem: `couldn’t find “${CONFIG.MODE_CUSTOM}” under Show fields`, switched: false };
    click(opt);
    const ok = await waitFor(() => { const i = modeInput(); return i && modeValue(i) === want; }, 3000);
    return ok ? { problem: '', switched: true } : { problem: `Show fields didn’t change to “${CONFIG.MODE_CUSTOM}”`, switched: false };
  }

  // Closes Jira's pop-up menus by clicking a neutral spot on the form (its title). Never Esc: that would
  // close the whole create form.
  function clickTitle(form) {
    click(form.querySelector('h1, h2, [data-testid*="title"]') || form);
  }

  // Closes "Configure fields": its Done / Close button (in the list, or a few levels around it), otherwise a
  // click on the form's title. Further out, only buttons with a word like Done count, so the create form's
  // own ✕ is never clicked.
  async function closePanel(panel, form) {
    const named = (b) => /^(done|save|apply|close|ok|confirm)$/i.test(norm(b.textContent)) && visible(b);
    let done = [...panel.querySelectorAll('button')].find((b) => named(b) || (/close|done/i.test(b.getAttribute('aria-label') || '') && visible(b)));
    for (let el = panel.parentElement, i = 0; !done && el && el !== form && el !== document.body && i < 3; el = el.parentElement, i++) {
      done = [...el.querySelectorAll('button')].find(named);
    }
    if (done) click(done);
    else clickTitle(form); // no button: close it the way Jira closes its pop-up menus
    return waitFor(() => !visible(panel), 2000);
  }

  // Sets the user's "Configure fields" to Custom fields with the list ticked. Returns { problem ('' when it
  // worked), changed (boxes clicked), switched (Show fields changed), closed (the list closed again) }.
  // Jira saves each tick as it's made, so a list left open doesn't undo anything.
  async function enforce(form) {
    let problem = await openList(form);
    if (problem) return { problem };
    const mode = await setCustom();
    if (mode.problem) { clickTitle(form); return { problem: mode.problem }; }
    let panel = await waitFor(editablePanel, 3000);
    if (!panel && !modeInput()) { // picking Custom fields closed the list: open it again
      problem = await openList(form);
      if (problem) return { problem, switched: mode.switched };
      panel = await waitFor(editablePanel, 3000);
    }
    if (!panel) { clickTitle(form); return { problem: 'the field checkboxes couldn’t be changed', switched: mode.switched }; }
    let changed = 0;
    for (const { name, el } of fieldBoxes(panel).map((b) => ({ name: norm(boxLabel(b)), el: b })).filter((x) => x.name)) {
      // Jira can redraw the list after a change: the box is only looked up again if it was replaced.
      const cur = el.isConnected ? el : fieldBoxes(panel).find((x) => norm(boxLabel(x)) === name);
      if (!cur || isLocked(cur) || isOn(cur) === SHOW.has(name)) continue;
      click(cur);
      changed++;
      await waitFor(() => !cur.isConnected || isOn(cur) === SHOW.has(name), 600, 20); // on as soon as it's taken
    }
    const closed = await closePanel(panel, form);
    log(`Configure fields: ${mode.switched ? 'set to Custom fields, ' : ''}${changed} change(s)${closed ? '' : ', list left open'}`);
    return { problem: '', changed, switched: mode.switched, closed: !!closed };
  }

  // ---------- Run (the Run button in the Call Handler's Settings) ----------
  // Waits until the Call Handler says the form is ready (its panel and defaults, Team too, are done), so Field
  // Lock never works on the form while the Call Handler is still filling it in. Resolves with the form, or null
  // if it closed. After CONFIG.READY_MAX_MS it goes ahead with whatever form is open.
  let cancelWait = null;
  function formReady() {
    return new Promise((resolve) => {
      let done = false, seenOpen = false, stopWatch = null;
      const finish = (form) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (stopWatch) stopWatch();
        cancelWait = null;
        resolve(form);
      };
      const timer = setTimeout(() => { const f = formElement(); finish(f && f.isConnected ? f : null); }, CONFIG.READY_MAX_MS);
      cancelWait = () => finish(null);
      stopWatch = onForm((st, form) => {
        if (st === 'ready') finish(form);
        else if (st === 'opening') seenOpen = true;
        else if (seenOpen) finish(null); // closed while it was being set up
      });
      if (done) stopWatch(); // it was already ready
    });
  }

  let running = false;
  async function runOnce() {
    if (running) return;
    running = true;
    try {
      const form = await formReady();
      if (!active) return; // the Call Handler turned it off meanwhile
      if (!form || !form.isConnected) { toast('Field Lock: open the create form, then click Run again.', 'warn'); return; }
      busy(true);
      let r;
      try { r = await enforce(form); } finally { busy(false); }
      if (r.problem) {
        console.warn(`[${PLUGIN.name}]`, r.problem);
        toast(`Field Lock: ${r.problem}. Check “Configure fields” on the form.`, 'warn');
      } else {
        const did = [
          r.switched ? `Show fields set to ${CONFIG.MODE_CUSTOM}` : '',
          r.changed ? `${r.changed} field${r.changed === 1 ? '' : 's'} changed` : '',
        ].filter(Boolean);
        const close = r.closed ? '' : ' Close “Configure fields” when you’re ready.';
        toast((did.length ? `Field Lock: ${did.join(', ')}.` : 'Field Lock: your fields already match the team’s list.') + close, 'ok');
      }
    } catch (err) {
      console.warn(`[${PLUGIN.name}]`, err);
      toast('Field Lock: something went wrong. Details are in the browser console (F12).', 'warn');
    } finally {
      running = false;
    }
  }

  function toast(text, kind = 'warn') {
    const el = document.createElement('div');
    el.textContent = text;
    Object.assign(el.style, { position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: 2147483647,
      maxWidth: '520px', padding: '12px 16px', borderRadius: '8px', background: kind === 'ok' ? '#1f6f50' : '#b65c02', color: '#fff',
      font: '14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', boxShadow: '0 8px 20px rgba(0,0,0,.4)' });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), kind === 'ok' ? 6000 : 9000);
  }
  const log = (...a) => { try { if (localStorage.getItem('chs-debug') === '1') console.log(`[${PLUGIN.name}]`, ...a); } catch (_) { /* storage blocked */ } };

  // ── What the plugin does: nothing until Run is clicked ──
  let active = false;
  function start() { active = true; }

  // ── Undo everything start() did ──
  function stop() {
    if (!active) return;
    active = false;
    if (cancelWait) cancelWait(); // a Run still waiting for the form
    while (busyCount) busy(false);
  }

  // ── The create form (from the plugin template 1.2.0, for the Call Handler 5.9+) ──
  // formElement(): the create form, or null when it isn't open.
  const formElement = () => document.querySelector('[data-chs-form-root]');
  // onForm(fn): fn(state, form) runs now and whenever the form's stage changes: 'opening' (Jira is building
  // it), 'ready' (the Call Handler's panel and defaults are done; the best time to change the form) or
  // 'closed' (form is null). Returns a function that stops it.
  function onForm(fn) {
    const r = document.documentElement;
    let last = null;
    const tell = () => {
      const st = (r && r.getAttribute('data-chs-form')) || 'closed';
      if (st === last) return;
      last = st;
      try { fn(st, st === 'closed' ? null : formElement()); } catch (err) { console.warn(`[${PLUGIN.name}]`, err); }
    };
    const mo = new MutationObserver(tell);
    if (r) mo.observe(r, { attributes: true, attributeFilter: ['data-chs-form'] });
    document.addEventListener('callhandler:form', tell);
    tell();
    return () => { mo.disconnect(); document.removeEventListener('callhandler:form', tell); };
  }

  // ── Talking to the Call Handler (from the plugin template 1.2.0, plus Run) ──
  // Two ways, so it connects however Tampermonkey runs each script and whichever loads first:
  // this plugin's details on the page's <html> element plus a "callhandler:register" event; the Call Handler
  // answers with data-chs-state-<name> = on / off on <html> plus a "callhandler:state" event (JSON text).
  // <name> is the plugin's name without its "Plugin-" (or older "CHS-") prefix, here "field-lock".
  // Run: the Call Handler sends a "callhandler:run" event and sets data-chs-run-<name> to a fresh id on <html>;
  // each id runs once. Field Lock only runs from the Run button, so it does nothing without the Call Handler.
  const SLUG = PLUGIN.name.replace(/^(Plugin|CHS)-/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const MARK = `data-chs-plugin-${SLUG}`;
  const STATE = `data-chs-state-${SLUG}`;
  const RUN = `data-chs-run-${SLUG}`;
  const read = (e) => { try { return typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail; } catch (_) { return null; } };
  const apply = (on) => { if (on) start(); else stop(); };
  let lastRunId = '';
  function runRequest(id) {
    if (!id || id === lastRunId) return;
    lastRunId = id;
    if (active) runOnce();
  }

  function register() {
    const r = document.documentElement;
    if (r && r.getAttribute(MARK) !== JSON.stringify(PLUGIN)) r.setAttribute(MARK, JSON.stringify(PLUGIN));
    document.dispatchEvent(new CustomEvent('callhandler:register', { detail: JSON.stringify(PLUGIN) }));
  }
  function watchRoot(r) {
    lastRunId = r.getAttribute(RUN) || ''; // a run from before this script started isn't repeated
    register();
    const st = r.getAttribute(STATE);
    if (st) apply(st === 'on');
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.attributeName === STATE) { const v = r.getAttribute(STATE); if (v) apply(v === 'on'); }
        else if (m.attributeName === MARK) { if (!r.hasAttribute(MARK)) register(); }
        else runRequest(r.getAttribute(RUN));
      }
    }).observe(r, { attributes: true, attributeFilter: [STATE, MARK, RUN] });
  }

  document.addEventListener('callhandler:state', (e) => { // on page load, and whenever the switch changes
    const d = read(e);
    if (d && d.name === PLUGIN.name) apply(d.enabled === true);
  });
  document.addEventListener('callhandler:run', (e) => { // the Run button in Settings
    const d = read(e);
    if (d && d.name === PLUGIN.name) runRequest(String(d.id || ''));
  });
  document.addEventListener('callhandler:ready', register); // the Call Handler started after this script
  if (document.documentElement) watchRoot(document.documentElement);
  else new MutationObserver((_m, o) => { if (document.documentElement) { o.disconnect(); watchRoot(document.documentElement); } })
    .observe(document, { childList: true });
})();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window,
   ((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window).XMLHttpRequest);

// ═══════════════════════ PLUGIN: Plugin-KAPreview 1.7.0 ═══════════════════════
// Built in from Plugin-KAPreview.user.js. It works as the separate script does (its switch or Run button is in Settings).
// Starts: once the page has loaded (its @run-at document-idle).
(function (window, XMLHttpRequest) {
  const run = () => {
// Plugin-KAPreview: a Call Handler plugin, built on Plugin-Template 1.2.0 (needs Call Handler 5.9 or later, which
// says when the create form is opening, ready and closed).
// It gives the Call Handler's Settings two separate switches, one for each part, in their own "KA Preview" section
// (GROUP below; a Call Handler that doesn't take plugin sections yet lists them under Plugins):
//  - "KAPreview" (Plugin-KAPreview): the sidebar on the create form.
//  - "KAPreview Window" (Plugin-KAPreview-Window): the KA window on Jira's main screen. This second name only
//    labels its switch; there's no second file to install.
//
// How it works
//  - Create form: once the form is on screen, a small "KAs" tab sits on its right edge. Click it (or press Alt+K)
//    to open the sidebar beside the form; ✕, Esc or Alt+K closes it. Every new create form starts with it closed.
//  - Main screen: a "KAs" tab sits on the right edge of the screen. Click it (or press Alt+K while no create form
//    is open) to open the KA window. Drag its title bar to move it and its bottom-right corner to resize it; it
//    opens where you last left it. ✕, Esc or Alt+K closes it. The tab steps aside while the create form is open,
//    and an open window stays behind the form (dimmed with the page) until the form closes.
//  - The two are separate: each has its own search box, results and open KA.
//  - Searching works like Confluence's own search bar (CQL siteSearch), with your Confluence login on this site.
//    Only pages in the "Help Desk - Knowledge Articles" space (SPACE_NAMES) with titles starting "HD -" are listed.
//  - Click a KA to read it right there. "Open in Confluence" opens it in a new tab, so the page you're on is
//    never left. Ctrl+click a result to send it straight to a new tab. "Click here to expand..." sections open
//    and close as in Confluence, and any text whose colors would be hard to read is adjusted until it's readable.
//  - When there isn't room beside the create form, the form slides left while the sidebar is open (MAKE_ROOM).
//    On screens too narrow for both, the sidebar opens over the form's right side instead.

(function () {
  'use strict';

  // ---------------- CONFIG ----------------
  const CONFIG = {
    // Only KAs whose titles start with this are listed. Spaces, capitals and the kind of dash don't matter,
    // so "HD-" and "hd – " count too.
    TITLE_PREFIX: 'HD -',
    // Confluence spaces to search, by their name as shown in Confluence. Empty = every space you can see.
    SPACE_NAMES: ['Help Desk - Knowledge Articles'],
    // Or by space key (the part after /wiki/spaces/ in the space's address), e.g. ['HDKA']; skips looking the
    // name up. Both lists can be used together.
    SPACE_KEYS: [],
    WIDTH: 420,      // sidebar width (px) when there's room
    MIN_WIDTH: 300,  // with less room than this beside the form, the sidebar opens over the form's right side
    MAKE_ROOM: true, // slide the create form left while the sidebar is open, so the two fit side by side
    MAX_RESULTS: 25, // KAs listed per search
    KEY: 'KeyK',     // Alt + this key: the sidebar while the create form is open, otherwise the KA window
    WINDOW_SIZE: [440, 640], // the KA window's first width and height (px); after that it keeps the size you give it
    WINDOW_TAB_TOP: '40%',   // how far down the right edge of the screen the KA window's tab sits
  };
  // ----------------------------------------

  const VERSION = '1.7.0';
  const GROUP = 'KA Preview'; // the Settings section both switches go in
  const PLUGIN = {
    name: 'Plugin-KAPreview', // Plugin-"Plugin-Name": same as @name and the file name
    version: VERSION,
    about: 'Sidebar beside the create form for finding and reading HD KAs (Alt+K)', // shown under its switch in Settings
    group: GROUP,
  };
  const WINDOW_PLUGIN = { // the second switch (Settings shows "KAPreview Window"); same file
    name: 'Plugin-KAPreview-Window',
    version: VERSION,
    about: 'KAs tab on Jira’s main screen that opens a movable KA window (Alt+K)',
    group: GROUP,
  };
  const RUN_WITHOUT_CALL_HANDLER = false; // true = also run when the Call Handler isn't installed

  const GAP = 12;                // space between the form, the sidebar and the window edge
  const MIN_HEIGHT = 420;        // the sidebar is at least this tall (when the window is), even beside a short form
  const FETCH = 50;              // results asked from Confluence per search, before the title check
  const TYPE_DELAY = 300;        // ms after the last key before it searches
  const MIN_CHARS = 2;
  const KEEP_MS = 5 * 60 * 1000; // searches and KAs already loaded are reused for this long
  const DIALOG = '[role="dialog"], [aria-modal="true"]';
  const ROOM = 'data-kap-room';  // on the box holding the create form while it's slid left
  const WIN_STORE = 'chs-kapreview-window'; // where the KA window was left and its size, in this browser
  const WIN_MIN = [320, 320];
  const WIKI = `${location.origin}/wiki`;

  // ── Small helpers ──
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const PREFIX_PARTS = CONFIG.TITLE_PREFIX.trim().match(/[a-z0-9]+|[^a-z0-9\s]/gi) || [];
  const PREFIX_RE = new RegExp(`^\\s*${PREFIX_PARTS.map((p) => (p === '-' ? '[-\u2013\u2014]' : escRe(p))).join('\\s*')}\\s*`, 'i');
  const PREFIX_WORD = PREFIX_PARTS.filter((p) => /[a-z0-9]/i.test(p)).join(' '); // "HD": narrows what Confluence sends back
  const hasPrefix = (t) => PREFIX_RE.test(String(t || ''));
  const marked = (s) => esc(String(s || '').replace(/\s+/g, ' ').trim()).replace(/@@@hl@@@/g, '<mark>').replace(/@@@endhl@@@/g, '</mark>');
  const unmarked = (s) => String(s || '').replace(/@@@(end)?hl@@@/g, '');
  const setHidden = (el, v) => { if (el && el.hidden !== v) el.hidden = v; };
  const day = (iso) => { const t = Date.parse(iso); return t ? new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
  const metaLine = (parts) => { const s = parts.filter(Boolean).join(', '); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };
  const keep = (map, key, val, max) => { map.delete(key); map.set(key, val); while (map.size > max) map.delete(map.keys().next().value); };
  const fresh = (e) => e && Date.now() - e.at < KEEP_MS;
  const px = (n) => `${Math.round(n)}px`;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const isKaKey = (e) => e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === CONFIG.KEY;
  const log = (...a) => { if (window.localStorage && localStorage.getItem('chs-debug') === '1') console.log('[Plugin-KAPreview]', ...a); };

  function titleHtml(t) { // "HD -" in a quieter color, the rest as is
    const m = String(t || '').match(PREFIX_RE);
    if (!m || !PREFIX_PARTS.length) return esc(t);
    return `<span class="kap-pre">${esc(t.slice(0, m[0].length))}</span>${esc(t.slice(m[0].length))}`;
  }

  const svg = (d) => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    search: svg('<circle cx="7" cy="7" r="4.75"/><path d="m10.5 10.5 3.5 3.5"/>'),
    close: svg('<path d="m4 4 8 8M12 4l-8 8"/>'),
    back: svg('<path d="M10 3.5 5.5 8l4.5 4.5"/>'),
    book: svg('<path d="M2.5 3.5h3.75A1.75 1.75 0 0 1 8 5.25V13a1.5 1.5 0 0 0-1.5-1.5h-4zM13.5 3.5H9.75A1.75 1.75 0 0 0 8 5.25V13a1.5 1.5 0 0 1 1.5-1.5h4z"/>'),
    grip: '<svg class="kap-grip" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="currentColor">'
      + [4, 8, 12].map((y) => `<circle cx="6" cy="${y}" r="1.2"/><circle cx="10" cy="${y}" r="1.2"/>`).join('') + '</svg>',
  };

  // Loaded searches and KAs, shared by the sidebar and the window (each still has its own search and results).
  const searches = new Map(); // query → { hits, more, at }
  const articles = new Map(); // page id → { title, html, url, space, when, by, at }

  // ── Confluence (same site, so your Confluence login is used and no extra permissions are needed) ──
  async function api(path, signal) {
    const res = await fetch(path, { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal });
    const json = /json/i.test(res.headers.get('content-type') || '');
    if (!res.ok || !json) {
      const e = new Error(res.ok ? 'Confluence sent a page instead of data' : `Confluence answered ${res.status}`);
      e.status = res.ok ? 'page' : res.status;
      throw e;
    }
    return res.json();
  }

  const quote = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  const plainWords = (s) => s.replace(/[+\-&|!(){}[\]^~*?:\\/"'<>=]/g, ' ').replace(/\s+/g, ' ').trim();

  function cql(field, text, keys) {
    const parts = [`${field} ~ ${quote(text)}`, 'type = page'];
    if (PREFIX_WORD) parts.push(`title ~ ${quote(PREFIX_WORD)}`);
    if (keys.length) parts.push(`space in (${keys.map(quote).join(', ')})`);
    return parts.join(' AND ');
  }

  // ── Which spaces: SPACE_NAMES are looked up once per page load to get their keys ──
  const WHERE = CONFIG.SPACE_NAMES.length ? ` in ${CONFIG.SPACE_NAMES.join(' or ')}` : '';
  const spaceName = (s) => unmarked(s).replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
  let spacesFound = null;
  function spaceKeys() {
    if (!CONFIG.SPACE_NAMES.length) return Promise.resolve(CONFIG.SPACE_KEYS);
    if (!spacesFound) spacesFound = findSpaces().catch((e) => { spacesFound = null; throw e; }); // failed: look again next search
    return spacesFound;
  }
  const warmUp = () => { spaceKeys().catch(() => { /* shown when you search */ }); }; // on open, before you type
  async function findSpaces() {
    const found = new Map(CONFIG.SPACE_NAMES.map((n) => [spaceName(n), '']));
    const take = (name, key) => { const n = spaceName(name); if (key && found.get(n) === '') found.set(n, key); };
    const done = () => [...found.values()].every(Boolean);
    for (const name of CONFIG.SPACE_NAMES) { // 1) Confluence's search, for a space with that name
      const qs = new URLSearchParams({ cql: `type = space AND title ~ ${quote(plainWords(name))}`, limit: '25' });
      try {
        for (const r of (await api(`/wiki/rest/api/search?${qs}`)).results || []) {
          const key = (r.space && r.space.key) || ((r.url || '').match(/\/spaces\/([^/?#]+)/) || [])[1];
          take((r.space && r.space.name) || r.title, key && decodeURIComponent(key));
        }
      } catch (e) { if (e.status !== 400) throw e; }
    }
    try { // 2) not found that way: Confluence's list of spaces, a page at a time
      for (let url = '/wiki/api/v2/spaces?limit=250', n = 0; url && !done() && n < 20; n++) {
        const d = await api(url);
        (d.results || []).forEach((sp) => take(sp.name, sp.key));
        const next = d._links && d._links.next;
        url = next ? (next.startsWith('/wiki') ? next : `/wiki${next}`) : '';
      }
    } catch (e) { if (e.status !== 400 && e.status !== 404) throw e; }
    const missing = CONFIG.SPACE_NAMES.filter((n) => !found.get(spaceName(n)));
    if (missing.length) {
      const e = new Error(`space not found: ${missing.join(', ')}`);
      Object.assign(e, { status: 'space', missing });
      throw e;
    }
    log('spaces', Object.fromEntries(found));
    return [...CONFIG.SPACE_KEYS, ...found.values()];
  }

  // Tries Confluence's site search first; if it can't read the words (symbols in them), the words alone, then
  // a plain text search.
  async function confluenceSearch(q, signal) {
    const keys = await spaceKeys();
    const seen = new Set();
    const tries = [['siteSearch', q], ['siteSearch', plainWords(q)], ['text', plainWords(q)]]
      .filter(([f, t]) => t && !seen.has(`${f}|${t}`) && seen.add(`${f}|${t}`));
    let last = null;
    for (const [field, text] of tries) {
      const qs = new URLSearchParams({ cql: cql(field, text, keys), limit: String(FETCH), excerpt: 'highlight_unescaped' });
      try {
        return parseSearch(await api(`/wiki/rest/api/search?${qs}`, signal));
      } catch (e) {
        if (e.status !== 400) throw e;
        last = e;
        log('search not accepted, trying the next way', field, text);
      }
    }
    throw last;
  }

  function parseSearch(d) {
    const base = (d._links && d._links.base) || WIKI;
    const raw = d.results || [];
    const hits = [];
    for (const r of raw) {
      const c = r.content || {};
      const title = c.title || unmarked(r.title);
      if (!c.id || !hasPrefix(title)) continue; // only "HD -" KAs
      hits.push({
        id: String(c.id),
        title,
        excerpt: r.excerpt || '',
        space: (r.resultGlobalContainer && r.resultGlobalContainer.title) || '',
        updated: r.friendlyLastModified || '',
        url: base + (r.url || (c._links && c._links.webui) || ''),
      });
    }
    log(`search: ${raw.length} from Confluence, ${hits.length} start with "${CONFIG.TITLE_PREFIX}"`);
    return {
      hits: hits.slice(0, CONFIG.MAX_RESULTS),
      more: hits.length > CONFIG.MAX_RESULTS || (raw.length >= FETCH && (d.totalSize || 0) > raw.length),
      at: Date.now(),
    };
  }

  async function fetchArticle(id, signal) {
    const path = (body) => `/wiki/rest/api/content/${encodeURIComponent(id)}?expand=${body},space,version`;
    let d = await api(path('body.export_view'), signal); // the version made for showing outside Confluence
    let html = d.body && d.body.export_view && d.body.export_view.value;
    const count = (re) => ((html || '').match(re) || []).length;
    if (!html || count(/\bexpand-control(?![-\w])/g) > count(/\bexpand-content(?![-\w])/g)) { // empty, or expand sections lost their insides
      d = await api(path('body.view'), signal);
      html = d.body && d.body.view && d.body.view.value;
    }
    const base = (d._links && d._links.base) || WIKI;
    const v = d.version || {};
    return {
      title: d.title || '',
      html: html || '',
      url: base + ((d._links && d._links.webui) || ''),
      space: (d.space && d.space.name) || '',
      when: v.when || '',
      by: (v.by && v.by.displayName) || '',
      at: Date.now(),
    };
  }

  // The KA's content, made safe to show inside Jira: no scripts, frames, forms or event handlers; links open
  // in a new tab (links within the KA scroll the panel); ids prefixed so they can't clash with Jira's.
  const DROP = 'script,style,link,meta,base,iframe,frame,frameset,object,embed,applet,input,select,textarea,noscript,template';
  const UNWRAP = 'button,form'; // their text stays, they stop being buttons or forms
  const URL_ATTR = /^(href|src|xlink:href|action|formaction|poster|background|data|srcset)$/;
  function cleanHtml(html) {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'); // nothing in here runs or loads
    const box = doc.body.firstElementChild || doc.createElement('div');
    box.querySelectorAll(DROP).forEach((n) => n.remove());
    expandSections(box, doc); // first, while their titles are still where Confluence put them
    box.querySelectorAll(UNWRAP).forEach((n) => n.replaceWith(...n.childNodes));
    for (const el of box.querySelectorAll('*')) {
      for (const { name, value } of [...el.attributes]) {
        const n = name.toLowerCase();
        const badUrl = URL_ATTR.test(n) && /^\s*(javascript|vbscript|data):/i.test(value) && !(n === 'src' && /^\s*data:image\//i.test(value));
        const badStyle = n === 'style' && /expression\s*\(|javascript:|position\s*:\s*(fixed|sticky|absolute)/i.test(value);
        if (n.startsWith('on') || n === 'autofocus' || n === 'contenteditable' || badUrl || badStyle) el.removeAttribute(name);
      }
      if (el.id) el.id = `kap-${el.id}`;
      if (el.tagName === 'A') {
        if (el.getAttribute('name')) el.setAttribute('name', `kap-${el.getAttribute('name')}`);
        const href = el.getAttribute('href') || '';
        if (href.startsWith('#')) el.setAttribute('data-kap-anchor', href.slice(1));
        else if (href) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
      } else if (el.tagName === 'IMG') {
        el.setAttribute('loading', 'lazy');
      }
      const hl = el.getAttribute('data-highlight-colour'); // a table cell's color in Confluence
      if (hl && /^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(hl.trim()) && !el.style.backgroundColor) el.style.backgroundColor = hl.trim();
    }
    box.querySelectorAll('table').forEach((t) => { // wide tables scroll sideways instead of stretching the panel
      const w = doc.createElement('div');
      w.className = 'kap-scroll';
      t.replaceWith(w);
      w.appendChild(t);
    });
    const out = document.createDocumentFragment();
    while (box.firstChild) out.appendChild(document.adoptNode(box.firstChild));
    return out;
  }

  // Confluence's expand sections ("Click here to expand...") need Confluence's own script to open. Each one
  // becomes the browser's own open/close section instead: closed at first, like in Confluence, and opened by
  // clicking its title (or Enter / Space on it).
  function expandSections(box, doc) {
    for (const c of box.querySelectorAll('.expand-container')) {
      const content = c.querySelector(':scope > .expand-content') || c.querySelector('.expand-content');
      if (!content) continue;
      const control = c.querySelector(':scope > .expand-control') || c.querySelector('.expand-control');
      const label = control && (control.querySelector('.expand-control-text') || control);
      const details = doc.createElement('details');
      details.className = 'kap-expand';
      const summary = doc.createElement('summary');
      summary.textContent = (label && label.textContent.replace(/\s+/g, ' ').trim()) || 'Click here to expand...';
      const inside = doc.createElement('div');
      inside.className = 'kap-expand-body';
      while (content.firstChild) inside.appendChild(content.firstChild);
      details.append(summary, inside);
      c.replaceWith(details);
    }
  }

  // ── Readable text: a KA's own colors were picked for Confluence's white page, so some can be hard to read here
  // (dark text in Jira's dark mode, light text on a light highlight). Any text below the usual readability
  // level (contrast 4.5 : 1) is made lighter or darker, keeping its color, until it reads clearly. ──
  const rgbOf = (s) => {
    const n = String(s).match(/^rgba?\(([^)]+)\)$/);
    if (!n) return null;
    const v = n[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return v.length >= 3 && v.slice(0, 3).every(Number.isFinite) ? [v[0], v[1], v[2], Number.isFinite(v[3]) ? v[3] : 1] : null;
  };
  const lum = ([r, g, b]) => {
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3])); // a see-through color on what's behind it
  function toHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, s, l];
  }
  function fromHsl([h, s, l]) {
    if (!s) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const t = (x) => { x = (x + 1) % 1; return 255 * (x < 1 / 6 ? p + (q - p) * 6 * x : x < 1 / 2 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p); };
    return [t(h + 1 / 3), t(h), t(h - 1 / 3)];
  }
  function readableColor(fg, bg) { // the same color, lighter or darker, or failing that near-white / near-black
    const hsl = toHsl(fg);
    const up = lum(bg) < 0.18; // a dark background wants lighter text
    for (let i = 1; i <= 20; i++) {
      const c = fromHsl([hsl[0], hsl[1], Math.max(0, Math.min(1, hsl[2] + (up ? 0.04 : -0.04) * i))]);
      if (contrast(c, bg) >= 4.5) return c;
    }
    return contrast([255, 255, 255], bg) >= contrast([23, 43, 77], bg) ? [255, 255, 255] : [23, 43, 77];
  }
  function makeReadable(doc, panel) {
    const base = rgbOf(getComputedStyle(panel).backgroundColor) || [255, 255, 255, 1];
    const bgs = new Map();
    const bgOf = (el) => { // the color behind an element: its own, or the nearest one behind it, or the panel's
      if (!el || el === doc) return base.slice(0, 3);
      if (bgs.has(el)) return bgs.get(el);
      const cs = getComputedStyle(el);
      const own = cs.backgroundImage === 'none' ? rgbOf(cs.backgroundColor) : null;
      const under = bgOf(el.parentElement);
      const bg = own && own[3] > 0 ? over(own, under) : under;
      bgs.set(el, bg);
      return bg;
    };
    for (const el of doc.querySelectorAll('*')) {
      if (el.closest('svg') || ![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue; // no text of its own
      const fg = rgbOf(getComputedStyle(el).color);
      if (!fg) continue;
      const bg = bgOf(el);
      const shown = over(fg, bg);
      if (contrast(shown, bg) >= 4.5) continue;
      el.style.setProperty('color', `rgb(${readableColor(shown, bg).map(Math.round).join(', ')})`, 'important');
    }
  }

  // ── Pieces shared by the sidebar and the window ──
  const skel = (widths) => widths.map((w) => `<span class="kap-skel" style="width:${w}%"></span>`).join('');
  const skelList = () => [[70, 95, 60], [55, 90, 75], [80, 85, 50], [62, 92, 68]]
    .map((w) => `<div class="kap-skel-row">${skel(w)}</div>`).join('');

  function errorText(e, what) {
    const s = e && e.status;
    if (s === 'space') return `Couldn’t find the Confluence space “${e.missing.join('”, “')}”. Check SPACE_NAMES at the top of the script against the space’s name in Confluence.`;
    if (s === 401 || s === 'page') return 'Confluence says you’re signed out. Open Confluence in another tab, sign in, then try again.';
    if (s === 403) return what === 'article' ? 'You don’t have access to this KA in Confluence.' : 'Confluence didn’t let you search. Your account may not have Confluence access.';
    if (s === 404) return what === 'article' ? 'This KA wasn’t found. It may have been moved or deleted.' : 'Confluence search wasn’t found on this site.';
    if (s === 429) return 'Confluence is limiting requests right now. Wait a few seconds, then try again.';
    if (s === 400) return 'Confluence couldn’t read that search. Try different words.';
    return `That didn’t load (${(e && e.message) || 'unknown error'}). Try again.`;
  }
  const errorBox = (e, what) => `<div class="kap-error" role="alert"><p>${esc(errorText(e, what))}</p>`
    + `<button class="kap-btn" type="button" data-kap-retry="${what}">Try again</button></div>`;

  function hitHtml(h) {
    const meta = metaLine([h.space, h.updated && `updated ${h.updated}`]);
    return `<li><a class="kap-hit" href="${esc(h.url)}" target="_blank" rel="noopener" data-kap-id="${esc(h.id)}">`
      + `<span class="kap-hit-title">${titleHtml(h.title)}</span>`
      + (h.excerpt ? `<span class="kap-hit-ex">${marked(h.excerpt)}</span>` : '')
      + (meta ? `<span class="kap-hit-meta">${esc(meta)}</span>` : '')
      + '</a></li>';
  }

  // ── The create form (from Plugin-Template 1.2.0 and the Call Handler 5.9+; no need to change these) ──
  // formElement(): the create form, or null when it isn't open.
  const formElement = () => document.querySelector('[data-chs-form-root]');
  // onForm(fn): fn(state, form) runs now and whenever the form's stage changes: 'opening' (Jira is building
  // it), 'ready' (the Call Handler's panel and defaults are done; the best time to change the form) or
  // 'closed' (form is null). Returns a function that stops it (call it in stop()).
  function onForm(fn) {
    const r = document.documentElement;
    let last = null;
    const tell = () => {
      const st = (r && r.getAttribute('data-chs-form')) || 'closed';
      if (st === last) return;
      last = st;
      try { fn(st, st === 'closed' ? null : formElement()); } catch (err) { console.warn(`[${PLUGIN.name}]`, err); }
    };
    const mo = new MutationObserver(tell);
    if (r) mo.observe(r, { attributes: true, attributeFilter: ['data-chs-form'] });
    document.addEventListener('callhandler:form', tell);
    tell();
    return () => { mo.disconnect(); document.removeEventListener('callhandler:form', tell); };
  }
  // The form's stage right now, and whether "Show form when ready" is still keeping it off screen.
  const formState = () => document.documentElement.getAttribute('data-chs-form') || 'closed';
  const formHeld = () => document.documentElement.classList.contains('bk-ch-holding');

  // Our pieces sit beside Jira's page (on <html>, not inside <body>), so nothing drawn in them wakes the Call
  // Handler's page watcher (it watches <body>) or Jira. One style sheet serves both parts.
  function ensure(root) {
    useStyle(true);
    if (!root.isConnected) document.documentElement.appendChild(root);
  }
  function makeRoot(id) {
    const root = document.createElement('div');
    root.id = id;
    root.className = 'kap-root';
    root.setAttribute('data-no-focus-lock', ''); // Jira's dialogs keep the keyboard to themselves; this lets you type here too
    return root;
  }
  function makeTab(id, panelId, edge) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = id;
    tab.className = edge ? 'kap-handle kap-edge' : 'kap-handle';
    tab.hidden = true;
    tab.title = 'Knowledge articles (Alt+K)';
    tab.setAttribute('aria-controls', panelId);
    tab.setAttribute('aria-expanded', 'false');
    tab.innerHTML = `${ICON.book}<span>KAs</span>`;
    return tab;
  }

  let styleEl = null;
  function useStyle(on) { // one style sheet for both parts, removed when both are switched off
    if (on) {
      if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'kap-style'; styleEl.textContent = CSS; }
      if (!styleEl.isConnected) (document.head || document.documentElement).appendChild(styleEl);
    } else if (styleEl && !Sidebar.isOn() && !KaWindow.isOn()) {
      styleEl.remove();
      styleEl = null;
    }
  }

  // ── One KA panel: search box, results and reading a KA. The sidebar and the window each make their own. ──
  const blank = () => ({ view: 'list', query: '', status: 'idle', results: [], more: false, error: null,
    hit: null, art: null, artStatus: '', artError: null });

  function makePanel(id, onClose) {
    let ui = blank();
    let alive = true;
    let searchCtl = null, artCtl = null, searchSeq = 0, artSeq = 0, typeTimer = 0, listScroll = 0;
    const panel = document.createElement('div');
    panel.className = 'kap-panel';
    panel.id = id;
    panel.hidden = true;
    panel.setAttribute('role', 'complementary');
    panel.setAttribute('aria-labelledby', `${id}-title`);
    panel.innerHTML = `
      <div class="kap-head">
        <h2 class="kap-title" id="${id}-title">Knowledge articles</h2>
        <button class="kap-icon-btn" type="button" data-kap-close aria-label="Close" title="Close (Alt+K)">${ICON.close}</button>
      </div>
      <div class="kap-search" role="search">
        ${ICON.search}
        <input class="kap-q" type="text" placeholder="Search HD KAs" autocomplete="off" spellcheck="false"
          aria-label="Search KAs whose titles start with ${esc(CONFIG.TITLE_PREFIX)}" aria-describedby="${id}-status">
        <button class="kap-icon-btn kap-clear" type="button" data-kap-clear hidden aria-label="Clear search">${ICON.close}</button>
      </div>
      <p class="kap-status" id="${id}-status" aria-live="polite"></p>
      <div class="kap-body" tabindex="-1"></div>`;
    const els = {
      head: panel.querySelector('.kap-head'),
      input: panel.querySelector('.kap-q'),
      clear: panel.querySelector('[data-kap-clear]'),
      status: panel.querySelector('.kap-status'),
      body: panel.querySelector('.kap-body'),
    };
    const abort = () => {
      if (searchCtl) searchCtl.abort();
      if (artCtl) artCtl.abort();
      clearTimeout(typeTimer);
    };

    function onType() {
      setHidden(els.clear, !els.input.value);
      clearTimeout(typeTimer);
      if (ui.view === 'article') { ui.view = 'list'; render(); }
      typeTimer = setTimeout(() => search(els.input.value), TYPE_DELAY);
    }

    async function search(raw, force) {
      clearTimeout(typeTimer);
      const q = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!force && q === ui.query && ui.view === 'list' && (ui.status === 'loading' || ui.status === 'ok')) return;
      ui.view = 'list';
      ui.query = q;
      if (searchCtl) searchCtl.abort();
      const seq = ++searchSeq;
      if (q.length < MIN_CHARS) {
        Object.assign(ui, { status: 'idle', results: [], more: false, error: null });
        render();
        return;
      }
      const cached = searches.get(q);
      if (!force && fresh(cached)) {
        Object.assign(ui, { status: 'ok', results: cached.hits, more: cached.more, error: null });
        render();
        return;
      }
      ui.status = 'loading';
      render();
      const ctl = searchCtl = new AbortController();
      try {
        const r = await confluenceSearch(q, ctl.signal);
        keep(searches, q, r, 20);
        if (!alive || seq !== searchSeq) return;
        Object.assign(ui, { status: 'ok', results: r.hits, more: r.more, error: null });
      } catch (e) {
        if (!alive || seq !== searchSeq || e.name === 'AbortError') return;
        console.warn('[Plugin-KAPreview]', e);
        Object.assign(ui, { status: 'error', error: e });
      }
      render();
    }

    async function openArticle(hit) {
      if (!hit) return;
      if (artCtl) artCtl.abort();
      const seq = ++artSeq;
      if (ui.view === 'list') listScroll = els.body.scrollTop;
      Object.assign(ui, { view: 'article', hit, art: null, artStatus: 'loading', artError: null });
      const cached = articles.get(hit.id);
      if (fresh(cached)) Object.assign(ui, { art: cached, artStatus: 'ok' });
      render();
      if (ui.artStatus === 'ok') return;
      const ctl = artCtl = new AbortController();
      try {
        const a = await fetchArticle(hit.id, ctl.signal);
        keep(articles, hit.id, a, 15);
        if (!alive || seq !== artSeq) return;
        Object.assign(ui, { art: a, artStatus: 'ok' });
      } catch (e) {
        if (!alive || seq !== artSeq || e.name === 'AbortError') return;
        console.warn('[Plugin-KAPreview]', e);
        Object.assign(ui, { artStatus: 'error', artError: e });
      }
      if (ui.view === 'article' && ui.hit === hit) render();
    }

    function back() {
      const hitId = ui.hit && ui.hit.id;
      if (artCtl) artCtl.abort();
      ui.view = 'list';
      render();
      els.body.scrollTop = listScroll;
      const a = hitId && [...els.body.querySelectorAll('.kap-hit')].find((x) => x.dataset.kapId === hitId);
      (a || els.input).focus({ preventScroll: true });
    }

    function jump(name) { // a link to a heading inside the KA
      const target = [...els.body.querySelectorAll('[id], a[name]')]
        .find((n) => n.id === `kap-${name}` || n.getAttribute('name') === `kap-${name}`);
      if (target) target.scrollIntoView({ block: 'start' });
    }

    async function copy(btn, text) {
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {
        const t = document.createElement('textarea');
        t.value = text;
        t.setAttribute('readonly', '');
        t.style.cssText = 'position:fixed;left:-9999px;opacity:0';
        panel.appendChild(t);
        t.select();
        try { ok = document.execCommand('copy'); } catch (__) { ok = false; }
        t.remove();
        btn.focus({ preventScroll: true });
      }
      btn.textContent = ok ? 'Copied' : 'Couldn’t copy';
      setTimeout(() => { if (btn.isConnected) btn.textContent = 'Copy link'; }, 1600);
    }

    function renderList() {
      const busy = ui.status === 'loading';
      let status = '';
      let html;
      if (ui.status === 'idle') {
        html = `<p class="kap-hint">Type a few words from the KA’s title or the problem, like “printer offline”. Only “${esc(CONFIG.TITLE_PREFIX)}” KAs${esc(WHERE)} are listed.</p>`;
      } else if (ui.status === 'error') {
        html = errorBox(ui.error, 'search');
      } else if (busy && !ui.results.length) {
        status = 'Searching…';
        html = skelList();
      } else if (!ui.results.length) {
        html = `<p class="kap-hint">No “${esc(CONFIG.TITLE_PREFIX)}” KAs${esc(WHERE)} match “${esc(ui.query)}”. Try fewer words or a different term.</p>`;
      } else {
        const n = ui.results.length;
        status = busy ? 'Searching…' : `${n} KA${n === 1 ? '' : 's'}`;
        html = `<ul class="kap-list${busy ? ' kap-busy' : ''}">${ui.results.map(hitHtml).join('')}</ul>`
          + (ui.more && !busy ? '<p class="kap-more">Confluence found more than these. Add words to narrow it down.</p>' : '');
      }
      els.status.textContent = status;
      els.body.innerHTML = html;
    }

    function renderArticle() {
      const h = ui.hit;
      const a = ui.art;
      els.status.textContent = '';
      let frame = els.body.querySelector('.kap-art');
      if (!frame || frame.dataset.id !== h.id) { // a different KA: new frame (same KA: only its content changes)
        els.body.innerHTML = `<div class="kap-art" data-id="${esc(h.id)}">
          <button class="kap-back" type="button" data-kap-back>${ICON.back}<span>Back to results</span></button>
          <h3 class="kap-art-title"></h3>
          <p class="kap-meta"></p>
          <div class="kap-actions">
            <a class="kap-btn kap-btn-main" target="_blank" rel="noopener">Open in Confluence</a>
            <button class="kap-btn" type="button" data-kap-copy="">Copy link</button>
          </div>
          <div class="kap-doc"></div>
        </div>`;
        frame = els.body.firstElementChild;
        els.body.scrollTop = 0;
        frame.querySelector('.kap-back').focus({ preventScroll: true });
      }
      const url = (a && a.url) || h.url;
      frame.querySelector('.kap-art-title').innerHTML = titleHtml((a && a.title) || h.title);
      frame.querySelector('.kap-meta').textContent = a
        ? metaLine([a.space, a.when && `updated ${day(a.when)}${a.by ? ` by ${a.by}` : ''}`])
        : metaLine([h.space, h.updated && `updated ${h.updated}`]);
      frame.querySelector('.kap-btn-main').href = url;
      frame.querySelector('[data-kap-copy]').setAttribute('data-kap-copy', url);
      const doc = frame.querySelector('.kap-doc');
      if (ui.artStatus === 'loading') doc.innerHTML = `<div class="kap-skel-row">${skel([92, 78, 96, 64, 88, 45])}</div>`;
      else if (ui.artStatus === 'error') doc.innerHTML = errorBox(ui.artError, 'article');
      else if (!a.html.trim()) doc.innerHTML = '<p class="kap-hint">This KA is empty in Confluence.</p>';
      else { doc.textContent = ''; doc.appendChild(cleanHtml(a.html)); makeReadable(doc, panel); }
    }

    function render() {
      setHidden(els.clear, !els.input.value);
      if (ui.view === 'article' && ui.hit) renderArticle(); else renderList();
    }

    panel.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-kap-close]')) { onClose(); return; }
      if (t.closest('[data-kap-clear]')) { els.input.value = ''; search(''); els.input.focus(); return; }
      if (t.closest('[data-kap-back]')) { back(); return; }
      const cp = t.closest('[data-kap-copy]');
      if (cp) { copy(cp, cp.getAttribute('data-kap-copy')); return; }
      const retry = t.closest('[data-kap-retry]');
      if (retry) { if (retry.getAttribute('data-kap-retry') === 'article') openArticle(ui.hit); else search(ui.query, true); return; }
      const anchor = t.closest('a[data-kap-anchor]');
      if (anchor) { e.preventDefault(); jump(anchor.getAttribute('data-kap-anchor')); return; }
      const hit = t.closest('a.kap-hit');
      if (hit && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { // Ctrl/Shift/middle-click: new tab
        e.preventDefault();
        openArticle(ui.results.find((r) => r.id === hit.dataset.kapId));
      }
    });
    els.input.addEventListener('input', onType);
    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); search(els.input.value); }
      else if (e.key === 'ArrowDown') {
        const first = els.body.querySelector('.kap-hit');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
    els.body.addEventListener('keydown', (e) => { // ↑/↓ between results, ↑ from the first one back to the search box
      const a = e.target.closest && e.target.closest('.kap-hit');
      if (!a || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      const all = [...els.body.querySelectorAll('.kap-hit')];
      const i = all.indexOf(a) + (e.key === 'ArrowDown' ? 1 : -1);
      if (i < 0) els.input.focus(); else if (all[i]) all[i].focus();
    });
    render();

    return {
      panel,
      head: els.head,
      focus() { els.input.focus(); els.input.select(); },
      escape() { if (ui.view !== 'article') return false; back(); return true; }, // Esc: back to results first
      reset() { abort(); ui = blank(); els.input.value = ''; render(); },
      destroy() { alive = false; abort(); },
    };
  }

  // ── Part 1, switch "KAPreview": the sidebar on the create form ──
  const Sidebar = (() => {
    let active = false, root = null, tab = null, p = null, roomStyle = null, stopForm = null;
    let open = false, form = null, ro = null, check = 0, lastPlace = '', lastFormFocus = null;
    const room = { box: null, key: '' };
    const offs = [];
    const listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };

    function fixedBox(el) { // the fixed box Jira centers the form in
      for (let n = el, i = 0; n && n !== document.body && i < 6; n = n.parentElement, i++) {
        if (getComputedStyle(n).position === 'fixed') return n;
      }
      return null;
    }

    // Slides the form left just enough for the sidebar, by narrowing the box it's centered in. Measured once
    // per window size (and form width), with the form where Jira puts it.
    function makeRoom(form, vw) {
      const key = `${vw}|${form.offsetWidth}`;
      if (room.box && room.box.isConnected && room.box.contains(form) && room.key === key) return;
      clearRoom();
      const box = fixedBox(form);
      if (!box) return;
      const r = form.getBoundingClientRect();
      const free = vw - r.right - GAP * 2;
      const shift = Math.floor(Math.min(CONFIG.WIDTH - free, r.left - GAP));
      room.box = box;
      room.key = key;
      if (shift <= 0 || free + shift < CONFIG.MIN_WIDTH) return; // already fits, or still wouldn't: leave the form where it is
      roomStyle.textContent = `[${ROOM}] { right: ${shift * 2}px !important; }`;
      box.setAttribute(ROOM, '');
    }

    function clearRoom() {
      if (!room.box) return;
      room.box.removeAttribute(ROOM);
      if (roomStyle) roomStyle.textContent = '';
      room.box = null;
      room.key = '';
    }

    function place() {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      if (open && CONFIG.MAKE_ROOM) makeRoom(form, vw); else clearRoom();
      const r = form.getBoundingClientRect();
      const space = vw - r.right - GAP * 2;
      const beside = space >= CONFIG.MIN_WIDTH;
      const w = Math.round(beside ? Math.min(CONFIG.WIDTH, space) : Math.min(CONFIG.WIDTH, vw - GAP * 2));
      const left = Math.round(beside ? r.right + GAP : vw - w - GAP);
      const top = Math.round(Math.max(GAP, r.top));
      const h = Math.round(Math.min(vh - top - GAP, Math.max(r.bottom - top, MIN_HEIGHT)));
      const tabLeft = Math.round(Math.min(r.right, vw - 34));
      const tabTop = Math.round(Math.max(GAP, r.top + 72));
      const key = [beside, w, left, top, h, tabLeft, tabTop].join();
      if (key !== lastPlace) {
        lastPlace = key;
        Object.assign(p.panel.style, { left: px(left), top: px(top), width: px(w), height: px(h) });
        p.panel.classList.toggle('kap-over', !beside);
        Object.assign(tab.style, { left: px(tabLeft), top: px(tabTop) });
      }
      setHidden(p.panel, !open);
      setHidden(tab, open);
    }

    function hideAll() {
      setHidden(p.panel, true);
      setHidden(tab, true);
      clearRoom();
    }

    function follow(f) { // watches this form's size, so the sidebar keeps to its side as it grows or narrows
      if (f === form) return;
      if (ro) ro.disconnect();
      ro = null;
      form = f;
      lastPlace = '';
      if (f && window.ResizeObserver) { ro = new ResizeObserver(update); ro.observe(f); }
    }

    function reset() { // the form closed: the next one starts with the sidebar closed and empty
      follow(null);
      clearInterval(check);
      check = 0;
      open = false;
      lastFormFocus = null;
      tab.setAttribute('aria-expanded', 'false');
      p.reset();
      hideAll();
    }

    // Shows, places or hides the tab and sidebar: when the Call Handler says the form's stage changed, when the
    // form changes size, when the window does, and once a second while the form is open (in case Jira swaps the
    // form out, or "Show form when ready" stops waiting). Nothing runs while no form is open.
    function update() {
      if (!active) return;
      if (formState() === 'closed') {
        if (form || open || check) reset(); else hideAll();
        return;
      }
      if (!check) check = setInterval(update, 1000);
      ensure(root);
      if (!roomStyle.isConnected) (document.head || document.documentElement).appendChild(roomStyle);
      follow(formElement());
      if (!form || formHeld()) { hideAll(); return; } // not on screen yet
      place();
    }

    function setOpen(v) {
      if (!active || open === v) return;
      const ours = root.contains(document.activeElement);
      open = v;
      tab.setAttribute('aria-expanded', String(v));
      lastPlace = '';
      update();
      if (v) {
        if (!p.panel.hidden) { p.focus(); warmUp(); }
        return;
      }
      if (!ours) return; // focus goes back to where you were on the form
      const back = lastFormFocus && lastFormFocus.isConnected && form && form.contains(lastFormFocus) ? lastFormFocus : tab;
      back.focus({ preventScroll: true });
    }

    // Runs before Jira's own key handling, so Esc in the sidebar never closes the whole create form.
    function onKey(e) {
      if (isKaKey(e)) {
        if (tab.hidden && p.panel.hidden) return; // no create form showing
        e.preventDefault();
        e.stopPropagation();
        setOpen(!open);
        return;
      }
      if (e.key === 'Escape' && open && root.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!p.escape()) setOpen(false);
      }
    }

    function start() {
      if (active || !document.body) return;
      active = true;
      root = makeRoot('kap-side');
      p = makePanel('kap-side-panel', () => setOpen(false));
      tab = makeTab('kap-side-tab', 'kap-side-panel', false);
      roomStyle = document.createElement('style');
      roomStyle.id = 'kap-room-style';
      root.append(tab, p.panel);
      ensure(root);
      tab.addEventListener('click', () => setOpen(true));
      listen(window, 'keydown', onKey, true);
      // Jira's form pulls the keyboard back when focus leaves it; focus moving into the sidebar is kept from it.
      listen(window, 'focusin', (e) => {
        if (root.contains(e.target)) e.stopImmediatePropagation();
        else if (e.target.closest && e.target.closest(DIALOG)) lastFormFocus = e.target; // checked against the form on close
      }, true);
      listen(window, 'resize', update);
      stopForm = onForm(update); // runs now, then whenever the form's stage changes
    }

    function stop() {
      if (!active) return;
      active = false;
      if (stopForm) stopForm();
      offs.splice(0).forEach((off) => off());
      clearInterval(check);
      if (ro) ro.disconnect();
      clearRoom();
      p.destroy();
      root.remove();
      roomStyle.remove();
      root = tab = p = roomStyle = stopForm = form = ro = null;
      open = false;
      check = 0;
      lastPlace = '';
      lastFormFocus = null;
      useStyle(false);
    }

    return { start, stop, isOn: () => active };
  })();

  // ── Part 2, switch "KAPreview Window": the KAs tab and movable KA window on Jira's main screen ──
  const KaWindow = (() => {
    let active = false, root = null, tab = null, p = null, stopForm = null, saveTimer = 0, ro = null;
    let open = false, dragging = false, box = null, focusBefore = null;
    const offs = [];
    const listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };

    function loadBox() { // where it was left and its size; the first time, top right under Jira's top bar
      try {
        const b = JSON.parse(localStorage.getItem(WIN_STORE) || 'null');
        if (b && [b.x, b.y, b.w, b.h].every(Number.isFinite)) return b;
      } catch (_) { /* nothing saved */ }
      const [w, h] = CONFIG.WINDOW_SIZE;
      return { x: document.documentElement.clientWidth - w - 48, y: 72, w, h };
    }
    function saveBox(now) {
      clearTimeout(saveTimer);
      const write = () => { try { localStorage.setItem(WIN_STORE, JSON.stringify(box)); } catch (_) { /* storage blocked */ } };
      if (now) write(); else saveTimer = setTimeout(write, 300);
    }

    function fit() { // keeps the window on screen and no bigger than the screen
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      box.w = clamp(box.w, WIN_MIN[0], vw - GAP * 2);
      box.h = clamp(box.h, WIN_MIN[1], vh - GAP * 2);
      box.x = clamp(box.x, 0, vw - box.w);
      box.y = clamp(box.y, 0, vh - box.h);
      Object.assign(p.panel.style, { left: px(box.x), top: px(box.y), width: px(box.w), height: px(box.h) });
    }

    function onDrag(e) { // drag by the title bar
      if (e.button !== 0 || e.target.closest('button, a, input')) return;
      e.preventDefault();
      const head = p.head;
      const dx = e.clientX - box.x;
      const dy = e.clientY - box.y;
      dragging = true;
      head.setPointerCapture(e.pointerId);
      p.panel.classList.add('kap-dragging');
      const move = (ev) => { box.x = ev.clientX - dx; box.y = ev.clientY - dy; fit(); };
      const end = () => {
        dragging = false;
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', end);
        head.removeEventListener('pointercancel', end);
        if (p) p.panel.classList.remove('kap-dragging');
        saveBox();
      };
      head.addEventListener('pointermove', move);
      head.addEventListener('pointerup', end);
      head.addEventListener('pointercancel', end);
    }

    function onResized() { // its bottom-right corner was dragged
      if (!open || dragging) return;
      const w = p.panel.offsetWidth;
      const h = p.panel.offsetHeight;
      if (!w || !h || (Math.abs(w - box.w) < 2 && Math.abs(h - box.h) < 2)) return;
      box.w = w;
      box.h = h;
      saveBox();
    }

    function syncTab() { // the tab shows on the main screen; while the create form is open it has its own
      if (!active) return;
      ensure(root);
      setHidden(tab, open || formState() !== 'closed');
    }

    function setOpen(v) {
      if (!active || open === v) return;
      const now = document.activeElement;
      const ours = root.contains(now);
      open = v;
      tab.setAttribute('aria-expanded', String(v));
      if (v) {
        focusBefore = now && now !== document.body && !ours ? now : null;
        fit();
        setHidden(p.panel, false);
        syncTab();
        p.focus();
        warmUp();
        return;
      }
      setHidden(p.panel, true);
      syncTab();
      if (!ours) return; // focus goes back to where you were before opening it, or to its tab
      const back = focusBefore && focusBefore.isConnected && focusBefore.getClientRects().length ? focusBefore : (tab.hidden ? null : tab);
      focusBefore = null;
      if (back) back.focus({ preventScroll: true });
    }

    function onKey(e) {
      if (isKaKey(e)) {
        if (formState() !== 'closed') return; // the create form's sidebar answers Alt+K then
        e.preventDefault();
        e.stopPropagation();
        setOpen(!open);
        return;
      }
      if (e.key === 'Escape' && open && root.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation(); // so Jira doesn't also act on it
        if (!p.escape()) setOpen(false);
      }
    }

    function start() {
      if (active || !document.body) return;
      active = true;
      root = makeRoot('kap-win');
      p = makePanel('kap-win-panel', () => setOpen(false));
      p.panel.classList.add('kap-window');
      p.head.title = 'Drag to move';
      p.head.insertAdjacentHTML('afterbegin', ICON.grip);
      tab = makeTab('kap-win-tab', 'kap-win-panel', true);
      tab.style.top = CONFIG.WINDOW_TAB_TOP;
      box = loadBox();
      root.append(tab, p.panel);
      tab.addEventListener('click', () => setOpen(true));
      p.head.addEventListener('pointerdown', onDrag);
      if (window.ResizeObserver) { ro = new ResizeObserver(onResized); ro.observe(p.panel); }
      listen(window, 'keydown', onKey, true);
      // Jira's dialogs pull the keyboard back when focus leaves them; focus in the window is kept from them.
      listen(window, 'focusin', (e) => { if (root.contains(e.target)) e.stopImmediatePropagation(); }, true);
      listen(window, 'resize', () => { if (open) fit(); });
      stopForm = onForm(syncTab); // runs now, then whenever the create form opens or closes
    }

    function stop() {
      if (!active) return;
      active = false;
      if (stopForm) stopForm();
      if (saveTimer) saveBox(true);
      offs.splice(0).forEach((off) => off());
      if (ro) ro.disconnect();
      p.destroy();
      root.remove();
      root = tab = p = ro = stopForm = focusBefore = null;
      open = dragging = false;
      useStyle(false);
    }

    return { start, stop, isOn: () => active };
  })();

  // ── Styles (Jira's own theme colors, so it follows light/dark mode) ──
  const CSS = `
.kap-root {
  --k-bg: var(--ds-surface-overlay, #ffffff);
  --k-sunken: var(--ds-surface-sunken, #f7f8f9);
  --k-text: var(--ds-text, #172b4d);
  --k-subtle: var(--ds-text-subtle, #44546f);
  --k-subtlest: var(--ds-text-subtlest, #626f86);
  --k-link: var(--ds-link, #0c66e4);
  --k-border: var(--ds-border, rgba(9, 30, 66, 0.14));
  --k-input: var(--ds-border-input, #8590a2);
  --k-hover: var(--ds-background-neutral-subtle-hovered, rgba(9, 30, 66, 0.06));
  --k-neutral: var(--ds-background-neutral, rgba(9, 30, 66, 0.06));
  --k-neutral-hover: var(--ds-background-neutral-hovered, rgba(9, 30, 66, 0.14));
  --k-skel: var(--ds-skeleton, rgba(9, 30, 66, 0.08));
  --k-focus: var(--ds-border-focused, #388bff);
  --k-mark: var(--ds-background-accent-yellow-subtler, #fff7d6);
  --k-shadow: var(--ds-shadow-overlay, 0 8px 12px rgba(9, 30, 66, 0.15), 0 0 1px rgba(9, 30, 66, 0.31));
  --k-shadow-float: 0 12px 32px rgba(9, 30, 66, 0.3), 0 0 1px rgba(9, 30, 66, 0.31);
}
.kap-root *, .kap-root *::before, .kap-root *::after { box-sizing: border-box; }
.kap-root [hidden] { display: none !important; }

.kap-root .kap-handle {
  all: unset; box-sizing: border-box; position: fixed; z-index: 520;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  width: 32px; padding: 10px 0; cursor: pointer;
  background: var(--k-bg); color: var(--k-subtle);
  border: 1px solid var(--k-border); border-left: 0; border-radius: 0 6px 6px 0;
  box-shadow: var(--k-shadow); font: 600 12px/1 var(--ds-font-family-body, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
}
.kap-root .kap-handle.kap-edge {
  right: 0; z-index: 405; border-left: 1px solid var(--k-border); border-right: 0; border-radius: 6px 0 0 6px;
}
.kap-root .kap-handle span { writing-mode: vertical-rl; letter-spacing: 0.04em; }
.kap-root .kap-handle:hover { color: var(--k-text); background: var(--ds-surface-overlay-hovered, #f1f2f4); }

.kap-root .kap-panel {
  position: fixed; z-index: 520; display: flex; flex-direction: column; overflow: hidden; margin: 0; padding: 0;
  background: var(--k-bg); color: var(--k-text); text-align: left;
  border-radius: var(--ds-border-radius-large, 8px); box-shadow: var(--k-shadow);
  font: 14px/1.43 var(--ds-font-family-body, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
  animation: kap-in 0.14s ease-out;
}
.kap-root .kap-panel.kap-over { box-shadow: var(--k-shadow-float); }
.kap-root .kap-panel.kap-window {
  z-index: 509; resize: both; min-width: ${WIN_MIN[0]}px; min-height: ${WIN_MIN[1]}px; /* just under Jira's dialogs (510) */
  border: 1px solid var(--k-border); box-shadow: var(--k-shadow-float); animation-name: kap-pop;
}
.kap-window .kap-head { cursor: move; user-select: none; touch-action: none; gap: 4px; padding-left: 14px; }
.kap-grip { flex: none; color: var(--k-subtlest); }
.kap-window.kap-dragging { opacity: 0.94; }
@keyframes kap-in { from { opacity: 0; transform: translateX(-8px); } }
@keyframes kap-pop { from { opacity: 0; transform: scale(0.98); } }
@media (prefers-reduced-motion: reduce) { .kap-root .kap-panel, .kap-root .kap-panel.kap-window { animation: none; } }

.kap-head { display: flex; align-items: center; gap: 8px; padding: 16px 12px 8px 20px; }
.kap-root .kap-title { margin: 0; flex: 1; font-size: 16px; font-weight: 600; line-height: 20px; color: var(--k-text); }
.kap-icon-btn {
  all: unset; box-sizing: border-box; display: inline-grid; place-items: center; width: 32px; height: 32px;
  border-radius: 4px; color: var(--k-subtle); cursor: pointer;
}
.kap-icon-btn:hover { background: var(--k-hover); color: var(--k-text); }

.kap-search { position: relative; margin: 4px 20px 0; }
.kap-search > svg { position: absolute; left: 11px; top: 12px; color: var(--k-subtle); pointer-events: none; }
.kap-root .kap-q {
  all: unset; box-sizing: border-box; display: block; width: 100%; height: 40px; padding: 0 40px 0 34px;
  border: 1px solid var(--k-input); border-radius: 6px; background: var(--ds-background-input, #ffffff);
  color: var(--k-text); font-size: 14px; cursor: text;
}
.kap-root .kap-q::placeholder { color: var(--k-subtlest); }
.kap-root .kap-q:focus { border-color: var(--k-focus); box-shadow: inset 0 0 0 1px var(--k-focus); }
.kap-clear { position: absolute; right: 4px; top: 4px; }

.kap-status { margin: 10px 20px 2px; font-size: 12px; color: var(--k-subtlest); }
.kap-status:empty { display: none; }
.kap-body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 6px 12px 24px; }
.kap-body:focus { outline: none; }

.kap-list { list-style: none; margin: 0; padding: 0; }
.kap-list.kap-busy { opacity: 0.55; }
.kap-hit { display: block; padding: 10px 8px; border-radius: 6px; color: var(--k-text); text-decoration: none; }
.kap-hit:hover { background: var(--k-hover); }
.kap-hit-title { display: block; font-weight: 600; color: var(--k-link); }
.kap-pre { color: var(--k-subtlest); font-weight: 500; }
.kap-hit-ex {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
  margin-top: 3px; font-size: 13px; line-height: 1.45; color: var(--k-subtle);
}
.kap-hit-meta { display: block; margin-top: 4px; font-size: 12px; color: var(--k-subtlest); }
.kap-body mark { background: var(--k-mark); color: inherit; border-radius: 2px; padding: 0 1px; }

.kap-hint { margin: 12px 8px; color: var(--k-subtle); line-height: 1.5; }
.kap-more { margin: 12px 8px 0; font-size: 12px; color: var(--k-subtlest); }
.kap-error {
  margin: 8px; padding: 12px 14px; border-radius: 4px; background: var(--k-sunken);
  border-left: 3px solid var(--ds-border-danger, #e2483d);
}
.kap-error p { margin: 0 0 10px; }
.kap-skel-row { padding: 10px 8px; }
.kap-skel { display: block; height: 10px; margin: 0 0 9px; border-radius: 3px; background: var(--k-skel); }

.kap-btn {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; height: 32px; padding: 0 12px;
  border-radius: 4px; background: var(--k-neutral); color: var(--k-text); font-size: 14px; font-weight: 500;
  cursor: pointer; text-decoration: none;
}
.kap-btn:hover { background: var(--k-neutral-hover); }
.kap-btn-main { background: var(--ds-background-brand-bold, #0c66e4); color: var(--ds-text-inverse, #ffffff); }
.kap-btn-main:hover { background: var(--ds-background-brand-bold-hovered, #0055cc); }

.kap-art { padding: 0 8px; }
.kap-back {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 4px; margin: 2px 0 10px -4px;
  padding: 4px 8px 4px 2px; border-radius: 4px; font-size: 13px; color: var(--k-subtle); cursor: pointer;
}
.kap-back:hover { background: var(--k-hover); color: var(--k-text); }
.kap-art-title { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; color: var(--k-text); }
.kap-meta { margin: 4px 0 12px; font-size: 12px; color: var(--k-subtlest); }
.kap-meta:empty { display: none; }
.kap-actions {
  display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid var(--k-border);
}

.kap-doc { font-size: 14px; line-height: 1.6; color: var(--k-text); overflow-wrap: anywhere; }
.kap-doc > :first-child { margin-top: 0; }
.kap-doc p, .kap-doc ul, .kap-doc ol,
.kap-doc pre, .kap-doc blockquote { margin: 0 0 10px; }
.kap-doc h1, .kap-doc h2 { margin: 20px 0 6px; font-size: 16px; font-weight: 600; line-height: 1.3; color: var(--k-text); }
.kap-doc h3 { margin: 18px 0 6px; font-size: 15px; font-weight: 600; line-height: 1.3; color: var(--k-text); }
.kap-doc h4, .kap-doc h5, .kap-doc h6 { margin: 16px 0 4px; font-size: 14px; font-weight: 600; color: var(--k-text); }
.kap-doc ul, .kap-doc ol { padding-left: 22px; }
.kap-doc li { margin: 2px 0; }
.kap-doc a { color: var(--k-link); }
.kap-doc img { max-width: 100%; height: auto; }
.kap-doc .kap-scroll { overflow-x: auto; margin: 0 0 12px; }
.kap-doc table { border-collapse: collapse; font-size: 13px; overflow-wrap: normal; }
.kap-doc th, .kap-doc td { padding: 6px 8px; border: 1px solid var(--k-border); vertical-align: top; text-align: left; }
.kap-doc th { background: var(--k-sunken); font-weight: 600; }
.kap-doc code, .kap-doc pre {
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 12px;
}
.kap-doc code { padding: 1px 4px; border-radius: 3px; background: var(--k-neutral); }
.kap-doc pre { padding: 10px 12px; border-radius: 6px; background: var(--k-sunken); overflow-x: auto; white-space: pre; }
.kap-doc pre code { padding: 0; background: none; }
.kap-doc blockquote { padding-left: 12px; border-left: 2px solid var(--k-border); color: var(--k-subtle); }
.kap-doc hr { margin: 16px 0; border: 0; border-top: 1px solid var(--k-border); }
.kap-doc .confluence-information-macro, .kap-doc .panel, .kap-doc [data-panel-type] {
  margin: 0 0 12px; padding: 10px 12px; border-radius: 6px; background: var(--k-sunken);
  border-left: 3px solid var(--ds-border-information, #1d7afc);
}
.kap-doc .confluence-information-macro-tip, .kap-doc [data-panel-type="success"] { border-left-color: var(--ds-border-success, #22a06b); }
.kap-doc .confluence-information-macro-note, .kap-doc .confluence-information-macro-warning,
.kap-doc [data-panel-type="warning"], .kap-doc [data-panel-type="error"] { border-left-color: var(--ds-border-warning, #e56910); }
.kap-doc .confluence-information-macro-icon, .kap-doc .aui-icon { display: none; }
.kap-doc .kap-expand { margin: 0 0 12px; border: 1px solid var(--k-border); border-radius: 6px; }
.kap-doc .kap-expand > summary {
  padding: 8px 12px; cursor: pointer; font-weight: 600; color: var(--k-link); border-radius: 6px; list-style-position: inside;
}
.kap-doc .kap-expand > summary:hover { background: var(--k-hover); }
.kap-doc .kap-expand > summary:focus-visible { outline: 2px solid var(--k-focus); outline-offset: -2px; }
.kap-doc .kap-expand[open] > summary { border-bottom: 1px solid var(--k-border); border-radius: 6px 6px 0 0; }
.kap-doc .kap-expand-body { padding: 10px 12px 2px; }

.kap-root button:focus-visible, .kap-root a:focus-visible { outline: 2px solid var(--k-focus); outline-offset: 2px; }
`;

  // ── Talking to the Call Handler (Plugin-Template 1.2.0's handshake, once for each of the two switches) ──
  // Two ways, so it connects however Tampermonkey runs each script and whichever loads first:
  // the plugin's details on the page's <html> element plus a "callhandler:register" event; the Call Handler
  // answers with data-chs-state-<name> = on / off on <html> plus a "callhandler:state" event (JSON text).
  // <name> is the plugin's name without its "Plugin-" (or older "CHS-") prefix: here "kapreview" for the
  // sidebar and "kapreview-window" for the window.
  const read = (e) => { try { return typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail; } catch (_) { return null; } };

  function connect(P, start, stop) {
    let hostSeen = false;
    const SLUG = P.name.replace(/^(Plugin|CHS)-/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const MARK = `data-chs-plugin-${SLUG}`;
    const STATE = `data-chs-state-${SLUG}`;
    const apply = (on) => { hostSeen = true; if (on) start(); else stop(); };

    function register() {
      const r = document.documentElement;
      if (r && r.getAttribute(MARK) !== JSON.stringify(P)) r.setAttribute(MARK, JSON.stringify(P));
      document.dispatchEvent(new CustomEvent('callhandler:register', { detail: JSON.stringify(P) }));
    }
    function watchRoot(r) {
      register();
      const st = r.getAttribute(STATE);
      if (st) apply(st === 'on');
      new MutationObserver(() => {
        const v = r.getAttribute(STATE);
        if (v) apply(v === 'on');
        if (!r.hasAttribute(MARK)) register();
      }).observe(r, { attributes: true, attributeFilter: [STATE, MARK] });
    }

    document.addEventListener('callhandler:state', (e) => { // on page load, and whenever the switch changes
      const d = read(e);
      if (d && d.name === P.name) apply(d.enabled === true);
    });
    document.addEventListener('callhandler:ready', register); // the Call Handler started after this script
    if (document.documentElement) watchRoot(document.documentElement);
    else new MutationObserver((_m, o) => { if (document.documentElement) { o.disconnect(); watchRoot(document.documentElement); } })
      .observe(document, { childList: true });
    setTimeout(() => {
      const hostThere = document.documentElement && document.documentElement.hasAttribute('data-chs-host');
      if (!hostSeen && !hostThere && RUN_WITHOUT_CALL_HANDLER) start();
    }, 5000);
  }

  connect(PLUGIN, Sidebar.start, Sidebar.stop);
  connect(WINDOW_PLUGIN, KaWindow.start, KaWindow.stop);
})();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window,
   ((typeof unsafeWindow !== 'undefined' && unsafeWindow) || window).XMLHttpRequest);
