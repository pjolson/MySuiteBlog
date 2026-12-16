import { defineConfig } from 'vitepress'
import { fileURLToPath } from 'node:url'
import { searchSections } from './data/csv-errors/catalogue.mjs'
import { basePath, indexableGuideSlugs } from './data/csv-errors/guides.mjs'
import { feedbackLocalPlugin } from '../server/csv-feedback/local.mjs'

export default defineConfig({
  title: 'MySuite',
  description: 'NetSuite implementation advisory and administration for internal teams. SOW review, project oversight, and ongoing support.',

  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['img/**/*.md', 'researchdocs/**', 'tests/**', 'scripts/**', 'server/**', 'netlify/**', '.local/**'],

  vite: {
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**', '**/server/**', '**/netlify/**'] } },
    plugins: [feedbackLocalPlugin(), {
      name: 'mysuite-csv-header-search',
      enforce: 'pre',
      transform(code, id) {
        // VitePress compiles the overlay as a Vue virtual module. Redirect its
        // one lookup import before compilation, retaining its complete UI.
        if (!id.replaceAll('\\', '/').endsWith('/VPLocalSearchBox.vue')) return
        const lookup = fileURLToPath(new URL('./data/csv-errors/header-search.mjs', import.meta.url))
        const feedback = fileURLToPath(new URL('./theme/components/CsvHeaderFeedback.vue', import.meta.url))
        const patched = code.replace(/from ['"]minisearch['"]/, `from ${JSON.stringify(lookup)}`)
        if (patched === code) throw new Error('Review the CSV search adapter for this VitePress version.')
        if (!patched.includes('<ul\n          ref="resultsEl"')) throw new Error('Review the CSV feedback integration for this VitePress version.')
        return {
          code: patched.replace('<script lang="ts" setup>', `<script lang="ts" setup>\nimport CsvHeaderFeedback from ${JSON.stringify(feedback)}`)
            .replace('maxlength="64"', '').replace('@submit.prevent=""', '@submit.prevent.stop=""')
            .replace('<ul\n          ref="resultsEl"', '<CsvHeaderFeedback :query="filterText" @close="emit(\'close\')" />\n        <p class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{{ results.length }} search results</p>\n        <ul\n          ref="resultsEl"'),
          map: null
        }
      }
    }]
  },

  sitemap: {
    hostname: 'https://mysuite.tech',
    transformItems(items) {
      const translatorPrefix = basePath.slice(1)
      return items.filter(item => {
        if (item.url === 'blog/firstpost') return false
        if (!item.url.startsWith(translatorPrefix) || item.url === translatorPrefix) return true
        const slug = item.url.slice(translatorPrefix.length).replace(/\/$/, '')
        return indexableGuideSlugs.has(slug)
      })
    }
  },

  head: [
    ['link', { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-192x192.png' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon-180.png' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'MySuite' }],
    // Logo sits inside the centre square, because LinkedIn comments and some chat
    // apps crop the sides. Source: img/assets/04_social/social-card.html
    ['meta', { property: 'og:image', content: 'https://mysuite.tech/social-card.png' }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'MySuite: a senior NetSuite advisor on your side of the table' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: 'https://mysuite.tech/social-card.png' }],
    ['script', {}, "if (location.pathname.startsWith('/tools/netsuite-csv-error-translator/')) window['ga-disable-G-R3FVBP7K9S'] = true;"],
    ['script', { src: 'https://analytics.ahrefs.com/analytics.js', 'data-key': 'JB7/uRXKgpaYMdBoftGA9Q', async: '' }],
    ['script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-R3FVBP7K9S' }],
    ['script', {}, "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', 'G-R3FVBP7K9S');"],
    // HubSpot tracking (portal 147146964). Gives HubSpot the original source and
    // first page seen, which it cannot know from the contact-page form alone.
    // Held off the CSV translator for the same reason GA4 is, one line above.
    ['script', {}, "if (!location.pathname.startsWith('/tools/netsuite-csv-error-translator/')) { var h = document.createElement('script'); h.type = 'text/javascript'; h.id = 'hs-script-loader'; h.async = true; h.defer = true; h.src = 'https://js-eu1.hs-scripts.com/147146964.js'; document.head.appendChild(h); }"],
  ],

  transformPageData(pageData) {
    const canonicalUrl = `https://mysuite.tech/${pageData.relativePath}`
      .replace(/index\.md$/, '')
      .replace(/\.md$/, '')

    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push(
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
      ['meta', { property: 'og:title', content: pageData.title + ' | MySuite' }],
      ['meta', { property: 'og:description', content: pageData.description || 'NetSuite implementation advisory and administration for internal teams. SOW review, project oversight, and ongoing support.' }]
    )

    // JSON-LD structured data for blog posts
    if (pageData.relativePath.startsWith('blog/') && !pageData.frontmatter.blog_index && !pageData.frontmatter.hidden) {
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': pageData.title,
        'description': pageData.description || '',
        'url': canonicalUrl,
        'author': {
          '@type': 'Person',
          'name': 'Patrick Olson',
          'url': 'https://mysuite.tech/about/'
        },
        'publisher': {
          '@type': 'Organization',
          'name': 'MySuite',
          'url': 'https://mysuite.tech',
          'logo': {
            '@type': 'ImageObject',
            'url': 'https://mysuite.tech/og-image.png'
          }
        }
      }
      if (pageData.frontmatter.date) {
        jsonLd.datePublished = new Date(pageData.frontmatter.date).toISOString().split('T')[0]
      }
      pageData.frontmatter.head.push(
        ['script', { type: 'application/ld+json' }, JSON.stringify(jsonLd)]
      )
    }

    // FAQ schema (per-page Q&A -> FAQPage JSON-LD).
    // The page must also render the same Q&A visibly for Google to honor it.
    if (pageData.frontmatter.faqSchema) {
      const faqByPath = {
        'blog/displayshipping.md': [
          { q: 'Why does the Address field on a NetSuite customer record show the billing address?', a: 'The ADDRESS field on the Main subtab always sources the default billing address. When a customer has different default billing and shipping addresses, the shipping one does not appear there, and no setting changes which address that field uses.' },
          { q: 'Can you change which address the NetSuite Address field sources?', a: 'Not natively. The field is fixed to the default billing address, so displaying the shipping address means adding a separate custom field rather than reconfiguring the standard one.' },
          { q: 'How do you display the default shipping address on a customer record?', a: 'Create a custom entity field of type Inline HTML, applied to Customer and displayed on the Main subtab, with a default value that references the shipping address fields. The field renders the address as formatted text alongside the standard one.' },
          { q: 'What field type displays formatted HTML on a NetSuite record?', a: 'Inline HTML. It renders markup rather than escaping it, which is what allows a custom field to present an address block, and optionally a map link, inside the record.' }
        ],
        'blog/centertabs.md': [
          { q: 'What is a NetSuite center tab?', a: 'A permanent tab in the NetSuite navigation bar. A center tab is associated with a Center, can hold categories, links and portlets, and can be limited to particular audiences rather than shown to everyone.' },
          { q: 'What feature must be enabled to create custom center tabs?', a: 'Custom Records, found under Setup, Company, Enable Features, on the SuiteCloud subtab. The Custom Centers options only appear under Customization once that feature is on.' },
          { q: 'Where do you create a custom center tab?', a: 'Customization, then Centers and Tabs, then New. The form asks for a label, the center to associate it with, any categories, and the portlets available on the tab landing page.' },
          { q: 'Can you control who sees a custom center tab?', a: 'Yes. Center tabs can be limited by audience, including roles, individual people, departments, groups, customers, vendors and partners.' },
          { q: 'Where does a custom tab appear in the navigation bar?', a: 'It depends on the center chosen. Selecting All places the tab next to Activities. Selecting a specific center such as Classic Center places it between Setup and Support.' }
        ],
        'blog/dynamiclinks_suiteanalytics.md': [
          { q: 'How do you create a drill-down link in a NetSuite saved search?', a: 'With a formula text field that builds a hyperlink and passes a value from the current row into a second saved search. The result is a clickable column that opens a different search filtered to the record on that line.' },
          { q: 'What does the native saved search drill-down do?', a: 'Summarizing results by group makes the grouped field clickable, and clicking it returns a summarized view of the same search. It works, but it is limited to the search you are already in and to the columns that search contains.' },
          { q: 'Why use a formula link instead of native grouping?', a: 'A formula link can point at an entirely different saved search, with different criteria and different columns, rather than re-presenting the search you started from.' }
        ],
        'about/index.md': [
          { q: 'What does a fractional NetSuite administrator do?', a: 'The same work a full-time administrator does, for a fraction of the month: support, configuration, reporting and training, worked against a prioritized backlog rather than a ticket queue. The arrangement is sized to your actual workload.' },
          { q: 'How much does NetSuite support cost?', a: 'I price ongoing work by the month rather than by the hour, sized to the workload rather than to a block of time. Scope comes out of a first conversation about your environment, so there is no standard rate to quote before that.' },
          { q: 'Do we need a full-time NetSuite administrator?', a: 'That depends on how much real administration work your account generates each month, which is usually less than people assume and more than nobody. What a NetSuite administrator actually costs walks through the workload bands and the three ways to cover the seat.' },
          { q: 'What does implementation support involve?', a: 'Acting as your independent expert in the room: SOW and scope review, design validation, change-order control, steering committee, user acceptance testing and knowledge transfer.' },
          { q: 'Do you replace our implementation partner?', a: 'No. The partner delivers the system and that is their job. I make sure your side of the project holds up its end, which is where most slips start, and I work alongside them rather than in competition with them.' }
        ],
        'blog/stringmatch.md': [
          { q: 'What is the CASE WHEN syntax in a NetSuite saved search?', a: 'CASE WHEN condition THEN result ELSE other result END. NetSuite formulas are evaluated by Oracle, so the syntax is standard Oracle SQL. String literals take single quotes, and double quotes produce an error because Oracle treats them as identifier delimiters rather than string delimiters.' },
          { q: 'Can a CASE WHEN formula have more than two outcomes?', a: 'Yes. Chain as many WHEN clauses as the logic needs. CASE evaluates them in order and stops at the first one that is true, so the narrowest condition belongs first. A broader condition placed above a narrower one will catch those rows before the narrower one ever runs.' },
          { q: 'Why does my CASE WHEN formula return Invalid Expression?', a: 'The most common cause is a mismatch between the formula field type and what the formula returns. Text results belong in Formula (Text), numbers in Formula (Numeric) and dates in Formula (Date). The error appears even when the syntax itself is correct.' },
          { q: 'Why do blank fields fall into the ELSE of my CASE statement?', a: 'Comparing any value to an empty field returns unknown rather than true or false, so rows with a blank value match no condition and land in the ELSE. Wrapping the field in NVL with a substitute value, such as NVL of the field and the text none, makes the comparison behave as expected.' },
          { q: 'Where can CASE WHEN be used in a saved search?', a: 'In results columns as a formula field, in criteria to filter on something the standard filters cannot express, in highlighting to drive a visual cue, and inside summary expressions to count or sum only the rows meeting a condition.' }
        ],
        'blog/getcertified.md': [
          { q: 'Which NetSuite certification should I get first?', a: 'SuiteFoundation Specialist remains the real starting point for anyone planning to work in NetSuite professionally, even though the free Associate exams now sit below it. It is the prerequisite for Administrator, ERP Consultant and the developer capstone, and roughly six months of hands-on use is enough to start studying.' },
          { q: 'How much do NetSuite certification exams cost?', a: 'The Specialist and Professional exams run 250 US dollars each. The Associate exams are free.' },
          { q: 'Where do you register for NetSuite certification exams?', a: 'Oracle moved exam registration and delivery to MyLearn in mid-2025. Webassessor is retired for new exams, so anyone who last registered there should start at MyLearn instead.' },
          { q: 'Which certification should a NetSuite administrator take?', a: 'Administrator Professional. It formalizes what an administrator already does day to day, and it expects SuiteFoundation plus roughly a year of real experience behind it.' },
          { q: 'Do NetSuite certifications expire?', a: 'Yes. The older model of retaking exams every couple of years is being replaced, and recertification has moved into MyLearn. The transitional New Release Quiz cycle has closed, so check MyLearn for the mechanism currently in force rather than relying on any published description of the old one.' }
        ],
        'blog/claude-netsuite-role-test.md': [
          { q: 'Can Claude create transactions in NetSuite through the AI Connector?', a: 'It could not in this test. On November 17, 2026 the connector offered no tool to create, edit or transform a transaction. The tools able to change data were record actions such as Approve and Close, plus file attach, detach and upload. Oracle can add tools later, and the roles being connected today already hold the permissions those tools would use.' },
          { q: 'Does the NetSuite role control what Claude can see and do?', a: 'Yes. In this test every read and every write attempted was bounded by the permissions of the connected role. NetSuite refused the writes the role was not entitled to make and allowed the ones it was, on identical tools against identical records.' },
          { q: 'Can I connect the Administrator role?', a: 'No, and the restriction is wider than the Administrator label. Oracle rules out that role, then extends the same bar on its Required Features and Permissions page to any role holding full permissions to access NetSuite features. The stated reason is to limit the damage if the security of the external AI client is compromised, so a role built only to avoid the Administrator name does not meet it.' },
          { q: 'What permissions does a role need to connect?', a: 'MCP Server Connection and Log In Using OAuth 2.0 Access Tokens. Oracle warns specifically against confusing that second one with the similarly named Log In Using Access Tokens permission. In this test everything else came from the delivered role.' },
          { q: 'Will Claude tell me when a role cannot see something?', a: 'Not reliably. In this test, roles lacking access to a record type usually received an empty result rather than an error. An empty answer and a genuinely empty data set look the same, so establish whether the role can see those records before treating nothing found as a finding.' },
          { q: 'Where can I see what Claude did in NetSuite?', a: 'In the script execution logs for the connector tool deployments, which were separate for SuiteQL and record actions. The record action log shows record type, record ID and action. The SuiteQL log shows query length and result count rather than the query itself, alongside a description the model wrote for its own call. A file attached through the connector produced no System Notes entry on the record in this test, so the execution log was the only record of it. Oracle retains these for twenty-one days in production and seven in sandbox.' }
        ],
        'blog/claude-for-manufacturing-netsuite.md': [
          { q: 'Does Claude for Manufacturing work with NetSuite?', a: 'Yes. Oracle NetSuite is one of four connectors and one of the two ERP options, and a plant connects one ERP. The plugin ships no NetSuite integration of its own. It uses the Oracle NetSuite connector enabled in Claude, which runs on the NetSuite AI Connector Service.' },
          { q: 'Can Claude for Manufacturing change records in NetSuite?', a: 'The Claude for Manufacturing product page states that the plugin does not write to systems of record. The plugin documentation describes the Oracle NetSuite connector as read and write, and describes Infor M3 as reading only. Both statements come from Anthropic. The practical limit is the NetSuite role a user signs in with, because that role decides what any write could reach.' },
          { q: 'What does Claude for Manufacturing cost for NetSuite customers?', a: 'There is no separate price for the plugin. Anthropic lists it as available on paid plans, including Enterprise purchased through AWS Marketplace. On the NetSuite side, Oracle states that the AI Connector Service is not a paid feature and that the MCP Standard Tools SuiteApp is free.' },
          { q: 'Does Claude use NetSuite AI Units?', a: 'No. Oracle puts external AI clients reaching the account through the AI Connector Service outside the AI Unit meter, because the model itself runs outside NetSuite. Your Claude plan carries that cost in its place.' },
          { q: 'Can I connect Claude to NetSuite with the Administrator role?', a: 'No. Oracle states that the NetSuite AI Connector Service does not support Administrator roles. Every request runs with the permissions of the role the user connected with, which is why role design is the control that matters here.' },
          { q: 'Do I need Advanced Bill of Materials or WIP for the plugin to work?', a: 'No, but the features enabled in your account decide what it can see. Bill of materials revisions, manufacturing routings and work in process transactions are only present when those features are on. Without them the plugin works from the records it can reach, such as items, work orders, purchase orders and inventory.' }
        ],
        'blog/netsuite-switching-implementation-partners.md': [
          { q: 'Can you switch NetSuite implementation partners mid-project?', a: 'Yes. Nothing prevents it, but the cost is usually underestimated. A new partner spends time rediscovering configuration decisions, integration behavior and migration choices that the existing partner already knows, and that period is billed to you while the original problems remain. There is also a technical question to answer first, because customizations delivered as a managed bundle or with locked objects may not be yours to modify regardless of who you hire next.' },
          { q: 'Who owns NetSuite customizations built by an implementation partner?', a: 'Two separate questions sit behind that one. Contractual ownership of the work product is decided by the agreement you signed, which is worth reading rather than assuming. Technical control is decided by how the customization was delivered. Objects deployed as account customizations can be edited by your administrator, while objects delivered in a managed bundle are updated at the solution provider discretion and may be locked against editing in your account.' },
          { q: 'What is a managed bundle in NetSuite?', a: 'A bundle whose updates are controlled by the solution provider that published it rather than by the account it is installed in. Oracle states that updates are pushed into your account at the discretion of the solution provider, that you cannot manually update one in production yourself, and that installing it grants the provider permission to install future updates at any time. If you no longer want it, the documented option is to uninstall it and stop receiving upgrades.' },
          { q: 'Can you edit a locked bundle object in NetSuite?', a: 'No. A bundle author can lock objects so that users in the installed account can view them but not edit them, and the pages for those objects do not display the buttons that would allow changes, including Edit, Delete and Change ID. A lock icon appears on list and view pages. Some types behave differently, so an administrator can create and customize a new instance of a locked custom form, and certain types such as Advanced PDF and HTML templates cannot be locked.' },
          { q: 'How do you tell which NetSuite customizations came from a partner bundle?', a: 'Open Customization, SuiteBundler, Search and Install Bundles, List and read the Managed column, which identifies the bundles in your account that are under an external update schedule. This is the fastest way to establish how much of your configuration is controlled by someone outside your company, and it is worth doing before any conversation about changing partners rather than after.' },
          { q: 'How long does it take a new NetSuite partner to get up to speed?', a: 'It depends on how much of the build is documented, which is usually less than anyone expects. On one project where the partner was close to a year into the work, my estimate was three to six months for a replacement firm to reach the position the existing one already held. That figure is specific to that account rather than a benchmark, but the shape holds: the less documentation exists, the more of the handover has to be rebuilt by inspection.' }
        ],
        'blog/netsuite-arm-revenue-recognition.md': [
          { q: 'What is the difference between Arrangement Transaction Date, Event Date and Source Date in NetSuite?', a: 'They are three of the start date sources on a revenue recognition rule. Arrangement Transaction Date is the date of the revenue arrangement, and it is the default. Event Date is the date of the event that creates the plan, such as billing or fulfillment. Source Date is the date of the record that generated the revenue element, such as the date of the sales order.' },
          { q: 'Why is there no revenue plan on my NetSuite revenue arrangement?', a: 'Check four things: the event that creates the plan may not have happened yet, the rule may read a start or end date that is blank on the revenue element, plan updates may be set to manual, or the rule and the item may be an invalid combination. Errors are logged on the Revenue Arrangement Message subtab of the arrangement.' },
          { q: 'Why does a 12 month contract recognize over 13 periods in NetSuite?', a: 'The end date source Rev Term in Months counts exact months from the plan start date. A contract that starts partway through a month also ends partway through a month, so twelve months touch thirteen accounting periods. The straight-line method on the rule decides whether the two partial periods receive a full share or a prorated one.' },
          { q: 'Can you change the revenue recognition rule on an existing contract in NetSuite?', a: 'Yes, on the revenue element. Oracle requires the forecast and actual revenue plans to be deleted first, and if recognition has started, the related journal entries have to be deleted before the plans. After the rule is changed, updating revenue plans generates new ones. Changing the rule on the item record does not change elements that already exist.' },
          { q: 'What happens when a revenue plan is taken off hold in NetSuite?', a: 'Revenue that was not recognized during the hold is recognized in the catch up period on the plan. The accounting preference Default Catch Up Period fills in that field, and its default is the current period. You can change the catch up period to any open period.' },
          { q: 'Does a NetSuite forecast revenue plan post to the general ledger?', a: 'No. The forecast plan is used only for forecasting and forecast reports. The actual revenue plan controls when revenue is posted, and nothing is recognized until revenue recognition journal entries are generated from it.' }
        ],
        'blog/netsuite-budget-import.md': [
          { q: 'How do you import a budget into NetSuite?', a: 'Go to Transactions, Financial, Set Up Budgets, Import. Download the budget template from that page, fill in one row per account with an amount for each period, select the file, review the field mapping, and click Run. The import requires the Set Up Budgets permission and does not require the Import CSV File permission. The fiscal year must already exist in Manage Accounting Periods, and the year in the file must match its name exactly.' },
          { q: 'Why does a NetSuite budget import reject account numbers?', a: 'Because the Account field accepts account names, internal IDs or external IDs, and Oracle states that account numbers cannot be used even when the Use Account Numbers preference is enabled. The value must match the Name field on the account record. A subaccount needs the parent and child names separated by a colon with a space on each side.' },
          { q: 'What happens if the budget category is not mapped during the import?', a: 'When the Multiple Budgets feature is enabled, Category is a required field. Oracle states that if the Budget Category field is not mapped during the import, its value defaults to the first budget category on the list, which is ordered alphabetically. The rows import successfully into that category, so the mapping should be confirmed before clicking Run.' },
          { q: 'Why does the Budget vs. Actual report show zeros after a budget import?', a: 'Oracle documents two causes. Budget data is not displayed when the Report by Period preference is set to Never, and it needs to be All Reports or Financials Only on the Analytics subtab of Set Preferences. Separately, when Multiple Budgets is enabled, financial statements with budget data default the Budget Category footer to Legacy, so a budget loaded into another category does not appear until that category is selected.' },
          { q: 'Can you update part of a NetSuite budget with a CSV file?', a: 'Not safely. Oracle warns that using a CSV file to update an existing budget record overwrites all existing budget data, and that any field without a value appears as blank. The file used for an update must contain a value in every field. The documented approach is to export the existing budget, change it, and reimport the complete data.' },
          { q: 'How do you keep the original budget and a reforecast in NetSuite?', a: 'Enable the Multiple Budgets feature and load each version into its own budget category. NetSuite allows only one budget per category per fiscal year, so without separate categories a revised import replaces the original. Budgets created before the feature was enabled are assigned to a category named Legacy.' },
          { q: 'Do NetSuite budgets stop spending that goes over budget?', a: 'No. Oracle states that budgets provide information for reports and do not control income and expense. Oracle publishes a separate SuiteApp, Expense Commitments and Budget Validation, that checks purchase orders, purchase requests and vendor bills against custom budgets. It does not support accounts without OneWorld and requires the Advanced Financials module.' },
        ],
        'blog/netsuite-year-end-close.md': [
          { q: 'Does NetSuite have a year-end close process?', a: 'No. Oracle documentation states that a formal year-end closing is not required, because NetSuite closes the fiscal year automatically once all of the periods in that year are closed. The method Oracle strongly recommends is automatic close, where NetSuite determines the retained earnings balance from the dates selected on the balance sheet. In practice this means the December period close is the year-end close.' },
          { q: 'Why do income and expense accounts not zero out at year end in NetSuite?', a: 'Because NetSuite does not post the closing balance to retained earnings. Oracle explains that posting it would zero out the past income statements and prevent them from being viewed. Instead, net income from prior fiscal years is reported in the retained earnings account, and net income for the current fiscal year to date is reported in the net income account. Together those two accounts represent the cumulative retained earnings balance.' },
          { q: 'Do you need to post a closing journal entry in NetSuite?', a: 'Not under the recommended approach. Oracle describes manual close, where journal entries zero out income and expense accounts and transfer the balance to retained earnings, as an option that is not recommended. Where a year-end entry is genuinely required by a statutory rule or a parent company reporting package, Oracle points to Period End Journal Entries rather than hand-built closing entries.' },
          { q: 'Does NetSuite file 1099 forms?', a: 'No. Oracle states that NetSuite does not support 1099-MISC forms. NetSuite provides customized saved searches so that vendor payment data can be handed to a third party provider, and the documentation names Sovos and Avalara as examples. Oracle also notes that the saved search might not contain everything required for reporting and that its output should be reviewed for accuracy before being exported.' },
          { q: 'How do you set up accounting periods for the next fiscal year in NetSuite?', a: 'Go to Setup, Accounting, Manage G/L, Manage Accounting Periods and click Set Up Full Year. You select the first fiscal month, enter the four digit fiscal year, choose a period format of calendar months, four weeks or four-four-five weeks, and decide whether the period name carries the starting or ending year. Oracle recommends Set Up Full Year because it generates all of the periods and the rollup hierarchy at once, and it requires the Manage Accounting Periods permission at Edit level or higher.' },
          { q: 'Why are tax periods separate from accounting periods in NetSuite?', a: 'Because tax reporting calendars do not always match accounting calendars, and in companies with international operations tax periods can vary between subsidiaries. Tax periods are maintained at Setup, Accounting, Taxes, Manage Tax Periods, which has its own Set Up Full Year button. Creating next year accounting periods without also creating the tax periods is a common omission, and the resulting error appears later than the configuration that caused it.' }
        ],
        'blog/netsuite-next-rollout.md': [
          { q: 'How do you enable NetSuite Next for a role?', a: 'An administrator opens the NetSuite Next Access page at Setup, Company, AI, NetSuite Next Access, selects one or more eligible roles, and sets each to NetSuite Next only, Optional or No access. Only the Administrator role can open the page. Roles with Advanced Partner Center, Customer Center, Employee Center, Partner Center or Vendor Center types are not eligible.' },
          { q: 'What is the difference between NetSuite Next only and Optional?', a: 'Optional lets users move between the current version of NetSuite and NetSuite Next from the profile menu, so they can return to the interface they know. NetSuite Next only switches the role at the next login, and Oracle states that depending on the role a user may not have the option to exit. Optional suits a pilot, and NetSuite Next only is a rollout decision.' },
          { q: 'Does Ask Oracle come with NetSuite Next access?', a: 'No. Ask Oracle is granted separately on its own access page and is off for every role by default. It also runs in the current NetSuite interface without enabling NetSuite Next at all, which makes it the lower risk first step.' },
          { q: 'Can you roll out NetSuite Next to individual users?', a: 'No. Oracle states that access is granted per role. Setting a role to Optional or to NetSuite Next only applies to every user assigned that role, so a pilot group of named people needs a custom role rather than a list of users.' }
        ],
        'blog/netsuite-ai-unit-monitoring.md': [
          { q: 'Where can I see AI unit usage in NetSuite?', a: 'Administrators can see total usage at Setup, Company, View Billing Information. In NetSuite Next, the Agent monitoring dashboard at Setup, Agent Management, Agent monitoring breaks usage down by capability and by person, shows a consumption trend across the term, and forecasts when the pool will run out.' },
          { q: 'Who can see the Agent monitoring dashboard?', a: 'Only users with the Administrator role, and only in NetSuite Next. Oracle states that no other role has access to the page or to the Agent monitoring investigation skill in Ask Oracle, which means the person who owns the budget often cannot see the spending.' },
          { q: 'Does NetSuite alert you before AI units run out?', a: 'It raises an AI Observation record when units are forecast to run out before the contract term ends, when a capability shows high usage, or when a custom agent uses an excessive number of units or fails repeatedly. Notifications are in-app rather than by email, and the thresholds are set by the system rather than by you.' }
        ],
        'blog/netsuite-ai-units.md': [
          { q: 'How many AI Units does NetSuite include?', a: 'Oracle provisions 1,000 AI Units per month of term for each eligible user licence, delivered upfront into one account-level pool. A 36-month term with ten General Access users produces 360,000 units available from day one, for the whole term.' },
          { q: 'Do NetSuite AI Units reset every month?', a: 'No. The allowance is calculated per month of term but provisioned upfront as a single pool covering the entire contract. Heavy use early leaves less available later, and unused units expire when the NetSuite term expires rather than rolling over.' },
          { q: 'Can you set AI Unit limits per user or per department?', a: 'No. Oracle documents no per-user, per-role or per-feature quota. Units are shared across the organization and tracked at account level, so spending is controlled indirectly through role access and feature toggles rather than through budgets.' },
          { q: 'Does using Claude or ChatGPT with NetSuite consume AI Units?', a: 'No. Oracle states that the NetSuite AI Connector does not consume AI Units, because the work runs on the external provider rather than inside NetSuite. Your AI provider bills you for it instead, so the cost moves rather than disappearing.' },
          { q: 'Do custom scripts consume AI Units?', a: 'Yes. Oracle states that SuiteApps using generative AI consume units, specifically including the SuiteScript Generative AI APIs. Scheduled automation draws on the same pool as people, and a high-frequency script can consume more than an entire team.' },
          { q: 'What happens when NetSuite AI Units run out?', a: 'Oracle says customers are expected to purchase more or pause any further usage of AI features. It does not document whether features stop immediately or whether any overage is billed, and it publishes no price for the add-on packs, so that is a question for your account team in writing.' }
        ],
        'blog/suitescript-2-1-migration.md': [
          { q: 'When does SuiteScript 1.0 stop working?', a: 'In NetSuite 2028.2. Oracle states that all new and existing scripts must use SuiteScript 2.1 by that release and that legacy versions will no longer run. Support narrows earlier than that: from 2027.1, SuiteScript 1.0 enters end-of-life support covering critical issues only.' },
          { q: 'Does SuiteScript 2.0 have to be converted too?', a: 'Yes, on the same deadline. Oracle instructs customers to transition all existing SuiteScript 2.0 and 2.x scripts before the 2028.2 release. The assumption that only 1.0 is affected is the most common misreading of this timeline.' },
          { q: 'Does the annotation 2.x mean 2.1?', a: 'No. Oracle states that the 2.x value indicates a script uses SuiteScript 2.0, not 2.1. A script annotated 2.x is a legacy script and is covered by the same deadline.' },
          { q: 'Is changing the annotation to 2.1 enough?', a: 'Not without testing. Oracle documents fourteen behavior differences between the versions, and several change values rather than raising errors, including decimal handling, date formats, parseInt behavior and what a RESTlet returns. Those surface downstream rather than in NetSuite.' },
          { q: 'Can AI convert our scripts?', a: 'Partly. Oracle provides a SuiteScript Upgrade agent skill that analyzes, converts and validates. Oracle also states that its validation is a static migration check rather than a substitute for functional testing, and warns against changing production behavior solely because a conversion completed without errors.' },
          { q: 'What about scripts that came from bundles or SuiteApps?', a: 'Managed bundle code belongs to whoever published it, so ask each publisher in writing which release ships their 2.1 version. Unmanaged bundles and abandoned SuiteApps are less clear, and that code may effectively have become yours to maintain.' },
          { q: 'Should every legacy script be converted?', a: 'No. Oracle recommends retiring scripts that are inactive, obsolete or duplicated rather than migrating them, and some older scripts can be replaced by native functionality that did not exist when they were written. Converting everything is the default when nobody makes a decision, and it is the most expensive option.' },
          { q: 'Are there any exceptions to the deadline?', a: 'Two are open as of October 2026. Oracle states that SuiteScript 2.1 client scripts are not supported in the Scriptable Cart, and that the SuiteTax Engine requires SuiteScript 2.0 for full functionality. No published date reconciles either with 2028.2, so both are worth tracking in each release preview.' }
        ],
        'blog/quickbooks-to-netsuite-migration.md': [
          { q: 'Can NetSuite import QuickBooks data directly?', a: 'Not through a QuickBooks-specific option. You export data from QuickBooks as files and load it with the NetSuite CSV Import Assistant, which handles up to 25,000 records or 50 MB per import job, or a partner or data migration specialist loads it with their own tools.' },
          { q: 'Can you migrate historical data from QuickBooks to NetSuite?', a: 'Yes, at three depths: opening balances with open transactions, summarized monthly balances, or full transaction detail. Most companies bring summary history plus open transactions and keep QuickBooks read-only for reference. Detailed history makes sense when audit, IPO, or analytics needs justify it.' },
          { q: 'How long does a QuickBooks to NetSuite migration take?', a: 'Partner guides typically put a QuickBooks to NetSuite move at three to six months, with standard financials-first projects sometimes finishing in 90 to 120 days. The biggest variable is how much time your own team can give the project.' },
          { q: 'How much does it cost to move from QuickBooks to NetSuite?', a: 'Oracle does not publish prices. Partner estimates for 2026 cite a base platform fee around $999 a month or more, about $129 to $199 per full user per month, and roughly $25,000 to $50,000 to implement a small financials-first project. Budget separately for the internal hours and any backfill.' },
          { q: 'Should we keep our QuickBooks chart of accounts?', a: 'No. Use the migration to redesign your chart around natural accounts, and move department, location, and product line detail into the NetSuite segments. A one-for-one copy carries every QuickBooks workaround into the new system.' },
          { q: 'Should we migrate at year-end?', a: 'Not necessarily. Any clean period end works. Year-end keeps the fiscal year in one system but collides with the year-end close and audit preparation. Whatever date you pick, close and lock that period in QuickBooks and plan at least one parallel close.' },
          { q: 'How much internal time does the migration take?', a: 'Partner benchmarks put a client project lead at 20 to 30 hours a week and finance, operations, and IT leads at 10 to 15 hours a week during peak phases. Oracle recommends budgeting for backfill so the work those people normally do still gets done.' },
          { q: 'Is QuickBooks Online Advanced enough instead of NetSuite?', a: 'It can be for a single-entity company whose main limits are users, accounts, or classes. NetSuite fits better when you need multiple subsidiaries, multiple currencies, inventory across locations, revenue recognition, or stronger approvals and controls.' }
        ],
        'blog/netsuite-month-end-close.md': [
          { q: 'What is the NetSuite Period Close Checklist?', a: 'It is a built-in, ordered task list that walks an accounting period from open to closed. Depending on the features enabled, it covers locking A/R, A/P and Payroll, resolving date and period mismatches, three inventory review tasks, intercompany adjustments and elimination, foreign currency revaluation, consolidated exchange rates, period end journals, GL audit numbering, and closing the period. Many accounts never use it and run close from a spreadsheet instead.' },
          { q: 'How long should a NetSuite month-end close take?', a: 'There is no single right answer, but if close regularly runs past the first week, something upstream is usually the cause rather than the accounting work itself. The most common culprit is invoicing that was meant to land at month end and drifted into the following month, which leaves accounting waiting on transactions that do not exist yet.' },
          { q: 'Can you reopen a closed period in NetSuite?', a: 'Yes, but it carries consequences that are easy to miss. If you reopen a period and edit an inventory transaction, the costing changes carry forward to every subsequent related transaction, which can move cost of goods sold inside months you have already reported on. If you do reopen a period, leave it open until the inventory cost recalculation finishes, because closing it again mid-recalculation causes errors and unpredictable results.' },
          { q: 'What happens if you skip intercompany elimination in NetSuite?', a: 'Intercompany elimination creates journal entries so that balances between related subsidiaries net out at the consolidated level rather than counting twice. Skip it and those entries stay on the subsidiary books, which shows up as balances sitting in subsidiaries where they do not belong. Because elimination sits near the end of the consolidation sequence, it also inherits any problem in the tasks before it.' },
          { q: 'Why does consolidated reporting look wrong after close?', a: 'The usual cause is the Calculate Consolidated Exchange Rates task. It is separate from Revalue Open Foreign Currency Balances and runs immediately after it, and teams frequently do the first and miss the second. Nothing errors when it is skipped, and each subsidiary still looks correct in its own currency, so the drift only appears at the consolidated level and often not until a later period.' },
          { q: 'Should you close the period before inventory costing finishes?', a: 'No. Oracle warns against closing a period while inventory cost recalculation is still in progress, because the results cannot be relied on. The Review Inventory Cost Accounting task is there to confirm that costing calculations are not currently running. On item records, the Cost Accounting Status field reports that state as Pending, Processing, Complete or Failed, and Oracle notes the field is hidden by default, so it is easy to assume recalculation finished when nobody has actually looked.' }
        ],
        'blog/netsuite-costing-method-decision.md': [
          { q: 'Can you change the costing method in NetSuite?', a: 'Not on an existing item. Once the costing method is saved on an item record, NetSuite locks it. Changing methods means adjusting the inventory of that item to zero, inactivating the item, and recreating it with an opening balance under the new method. Inventory you already hold cannot be converted to FIFO or LIFO automatically.' },
          { q: 'What is the default costing method in NetSuite?', a: 'Average costing is the default inventory costing method in NetSuite. A user with access to Accounting Preferences can change the default, and each item record can still be set to a different method when the item is created.' },
          { q: 'Can you use different costing methods for different items in NetSuite?', a: 'Yes. The default in Accounting Preferences only pre-fills new item records. Each item can use its own method, so one account can mix average, FIFO, standard, and lot costing. The method on each item is still locked once its record is saved.' },
          { q: 'Is LIFO available in NetSuite?', a: 'Yes, LIFO is available in most NetSuite editions, but not in the Australia edition. Like every costing method, it is locked once the item record is saved, so switching an existing item to LIFO means recreating the item rather than converting it.' },
          { q: 'What is group average costing in NetSuite?', a: 'Group average costing tracks one average cost for an item across a group of locations. It requires Multi-Location Inventory and location costing groups, and it keeps transfers between grouped locations from changing the cost of an item.' },
          { q: 'Why did the cost on my item change after I saved the transaction?', a: 'NetSuite runs inventory costing on a schedule, hourly or on a custom schedule, rather than at the moment you save. Backdated transactions and edits to earlier transactions also trigger recalculations that update the cost on later transactions.' },
          { q: 'Does group average costing work with WIP and routings?', a: 'No. Oracle lists only standard and average costing as compatible with Manufacturing Work In Process, and Manufacturing Routing requires assemblies on standard or average cost. Manufacturers who need WIP or routings have to cost those assemblies with one of those two methods.' },
          { q: 'What happens to cost when inventory goes negative in NetSuite?', a: 'NetSuite estimates the cost of the underwater fulfillment and posts a cost adjustment when stock comes back above zero. For FIFO, LIFO, specific, and lot items, a preference sets the estimate. Average items use the most recent above-water average cost.' }
        ],
        'blog/netsuite-account-audit.md': [
          { q: 'What should a NetSuite audit include?', a: 'Access and segregation of duties, accounting period discipline, configuration changes since go-live, script and integration health, reporting the business trusts, license and module utilization, and the customization the account depends on. Each finding should carry a risk level and an effort estimate so the results become a plan rather than a list.' },
          { q: 'How do I find segregation of duties conflicts in NetSuite?', a: 'Review role permissions for combinations that let one person create and approve the same transaction type, such as entering and approving vendor bills. NetSuite does not flag these natively, so the review means reading role permission levels side by side or using a tool built for the comparison.' },
          { q: 'How often should a NetSuite account be reviewed?', a: 'Once a year is a reasonable rhythm for a stable account, and immediately after major events: an implementation partner rolling off, a controller or administrator change, an acquisition, or an audit finding. Access reviews deserve a faster cycle than the full audit, quarterly in most organizations.' },
          { q: 'How long does a NetSuite system review take?', a: 'A capable administrator can complete a first pass of the areas in this guide in one to two focused days. The remediation behind the findings is the larger effort and depends on what turns up, which is why findings should be ranked by risk and effort before any fixing starts.' },
          { q: 'Do I need an outside firm to audit NetSuite?', a: 'No. The checks in this guide are runnable in house with administrator access. An outside review adds speed, a benchmark for what normal looks like across many accounts, and independence, which matters when the findings concern access that current staff granted themselves.' }
        ],
        'blog/netsuite-saved-search-gl-mismatch.md': [
          { q: 'Why is my NetSuite saved search total different from the income statement?', a: 'The usual causes, in order of likelihood: the search includes non-posting transactions, the Main Line filter is missing so headers and lines both count, the search filters by date while the statement is organized by posting period, or signed amounts on credit-balance accounts are flipping the math. Each is a search-definition fix rather than a ledger problem.' },
          { q: 'Should a GL tie-out search filter by date or by posting period?', a: 'Posting period. Financial statements are built on periods, and any transaction dated in one month but posted to another will disagree with a date filter. Adjustment periods never match a date filter at all, because their transactions carry ordinary dates while posting elsewhere.' },
          { q: 'What does the Main Line filter do in a transaction saved search?', a: 'Main Line set to true returns one row per transaction, the header. Main Line set to false returns the line-level rows. Leaving it blank returns both, which double counts amounts on any search that sums a transaction total and its lines together.' },
          { q: 'Why do revenue amounts show as negative in my saved search?', a: 'The Amount field is signed by debit and credit convention, and revenue accounts carry credit balances. Nothing is wrong with the data. For reconciliation searches, use the Debit Amount and Credit Amount fields so the search mirrors the ledger presentation instead of the signed transaction view.' },
          { q: 'Why does my consolidated report not equal the sum of my subsidiary searches?', a: 'Consolidated financial statements translate each subsidiary using consolidated exchange rates, and income accounts translate at a different rate type than balance sheet accounts. A search totaling base currency amounts per subsidiary is summing untranslated numbers. Compare at the single-subsidiary level first to separate translation effects from transaction differences.' }
        ],
        'blog/netsuite-administrator-cost.md': [
          { q: 'How much does a full-time NetSuite administrator cost?', a: 'In the US market, experienced NetSuite administrators mostly earn between $95,000 and $140,000 in base salary, and the fully loaded cost with benefits and overhead typically lands between $120,000 and $190,000 per year. Recruiting fees and a search that commonly takes two to four months add to the first-year cost.' },
          { q: 'What does fractional NetSuite administration mean?', a: 'A senior administrator covers the role for a defined portion of their time on an ongoing monthly basis. The same person handles support, configuration, reporting, and improvements every month, holding the system knowledge without the cost of a full-time seat.' },
          { q: 'How many hours of administration does a live NetSuite account need?', a: 'It varies with user count, customization, and integrations. Many mid-market accounts generate between twenty and eighty hours of genuine administration work per month. Counting your actual requests, builds, and fixes over the last few months gives a more honest number than any benchmark.' },
          { q: 'Is a support contract from a partner enough after go-live?', a: 'It can be, if your needs are occasional and you accept a reactive model. Support contracts answer tickets. They do not watch roles, integrations, or system health between tickets, and hours are often consumed by consultants learning your business before fixing the problem.' },
          { q: 'When does a full-time NetSuite administrator make sense?', a: 'When the genuine workload runs well past one hundred hours a month, or the environment spans many subsidiaries with heavy customization and constant change. At that scale a dedicated seat is justified, and a fractional admin can keep the system stable during the search and help interview candidates.' }
        ],
        'fractional-netsuite-administrator.md': [
          { q: 'What is a fractional NetSuite administrator?', a: 'A senior administrator who covers the role for a defined portion of the month, on an ongoing monthly basis. The same person handles support, configuration, reporting and improvements every month, holding the system knowledge without the cost of a full-time seat.' },
          { q: 'How is this different from a partner support contract?', a: 'A support contract answers tickets, and for occasional needs that can be enough. It is reactive by design, so nobody is watching roles, integrations or system health between tickets. A fractional administrator is the same person every month, working a prioritized backlog and accountable for the health of the system.' },
          { q: 'How do I know how much administration my account needs?', a: 'Count it. Look back over the last two or three months at support requests, report and search builds, role and permission changes, integration issues, month-end support and the improvement projects that never started, and put rough hours on each. Many mid-market accounts land between twenty and eighty hours a month.' },
          { q: 'How is a fractional NetSuite administrator priced?', a: 'By the month rather than by the hour, sized to the workload rather than to a block of time. Scope comes out of a first conversation about your environment, so there is no standard rate to quote before that. The arrangement can grow or shrink as the business changes.' },
          { q: 'Do you handle SuiteScript and integrations too?', a: 'Yes. Small scripts and integration fixes are part of the regular work, such as a one-click export of purchase order lines to Excel built in SuiteScript. Larger builds are quoted separately as fixed-fee projects, scoped to the work.' },
          { q: 'When should we hire a full-time administrator instead?', a: 'When the genuine workload runs well past one hundred hours a month, or the environment spans many subsidiaries with heavy customization and constant change. At that scale a dedicated seat is justified. I can keep the system stable during the search and help interview candidates.' },
          { q: 'Will we work with the same person every time?', a: 'Yes. I scope the work and I do the work, in every session. There are no juniors and no handoffs.' }
        ],
        'netsuite-implementation-support.md': [
          { q: 'What is NetSuite implementation support?', a: 'A senior NetSuite consultant working on the client side of an implementation: SOW and scope review, design validation, change-order control, steering committee, user acceptance testing and knowledge transfer. The partner delivers the system, and I make sure your side of the project holds up its end.' },
          { q: 'Do you take over from our implementation partner?', a: 'No. The partner delivers the system and that is their job. I work alongside them, I do not make changes in your account without being asked, and I raise concerns with the partner before anyone else.' },
          { q: 'When should we bring in client-side support?', a: 'Before you sign is best, because the SOW decides most of what follows. Teams also bring me in at kickoff, during testing and data migration, or when a project has slipped. The cheapest time to deal with a problem is before go-live.' },
          { q: 'Our implementation is behind schedule. Should we switch partners?', a: 'Usually not as a first move. A new partner has to rediscover configuration decisions, integrations and migration choices the current one already knows, and that period is billed to you while the original problems remain. On one project where the partner was close to a year into the work, my estimate was three to six months for a replacement firm to reach the same position. Check what transfers before you decide.' },
          { q: 'Will you make changes in our NetSuite account?', a: 'Only when asked. The partner is building the system. I take on functional or data work, such as CSV imports, saved searches, basic configuration and data validation, when the partner asks because their team is stretched, or when your team needs work that is outside the scope of the partner.' },
          { q: 'Do you also manage the project?', a: 'Yes, on the client side. I am PMP certified, and I manage the tasks your team owns against the plan the partner runs: UAT preparation, data preparation, training scheduling and business process documentation. The partner manages their own plan and their own team.' },
          { q: 'What happens after go-live?', a: 'By go-live I know why each configuration decision was made and where the workarounds are, so that knowledge stays on your side when the partner rolls off. Who supports the system after that is your call: your own team, the partner, or ongoing administration with me. I do not pitch for it during the project.' }
        ],
        'netsuite-advanced-revenue-management.md': [
          { q: 'What is NetSuite Advanced Revenue Management?', a: 'Advanced Revenue Management, or ARM, is the NetSuite feature set for revenue recognition, and it supports ASC 606 and IFRS 15. Each sale produces a revenue arrangement with a revenue element for each performance obligation, such as a line on the sale. Revenue is allocated across the elements by fair value, and each element is recognized on a plan built from a revenue recognition rule.' },
          { q: 'Do you implement Advanced Revenue Management?', a: 'No. Implementing ARM is work for NetSuite or a NetSuite partner. I work on accounts where it is already live, and during an implementation I can work on your side of the project alongside the partner.' },
          { q: 'Why does NetSuite start recognizing revenue on a different date than the sales order?', a: 'The default start date source on a revenue recognition rule is the revenue arrangement date. Unless the preference Use Transaction Date as Revenue Arrangement Date is checked, that date is the system date when NetSuite created the arrangement, which can be later than the date on the order.' },
          { q: 'Why did changing the item not change how existing contracts recognize?', a: 'Item settings are copied to the revenue element when the arrangement is created. Oracle states that item configuration changes do not affect revenue elements created before the change, so each existing sale has to be corrected on its own records.' },
          { q: 'Does a credit memo reduce the original revenue arrangement?', a: 'Not by itself. A credit memo created from an invoice gets its own revenue arrangement with a negative element. The negative element is linked to the original sale only when the two arrangements are merged.' },
          { q: 'Why does ARM create so many journal entries each month?', a: 'Month-end runs more than one process. Revenue recognition journal entries post first. The reclassification process then creates up to five adjustment journal entries, and it reverses the prior unbilled receivable adjustment before booking the current one. Each subsidiary and accounting book is processed separately.' },
          { q: 'What happens when an item has no fair value price?', a: 'It depends on the accounting preference Use Sales Price as Fair Value. When it is checked, NetSuite uses the sales price as the fair value and no error appears. When it is clear, allocation fails with an error and the arrangement is not compliant, which keeps it out of reclassification until it is fixed.' },
          { q: 'How is ARM work priced?', a: 'A defined review or cleanup is quoted as a fixed fee, scoped to the work. Ongoing help through month-end is part of fractional administration, which is priced by the month. Scope comes out of a first conversation about your account.' }
        ],
        'netsuite-customization.md': [
          { q: 'What NetSuite customization work do you take on?', a: 'SuiteScript and SuiteQL builds, reporting, data migration and integrations. Recent work includes a bulk-renewal Suitelet, an automated past-due process that sends each customer one email with one payment link, and a one-click export of purchase order lines to Excel.' },
          { q: 'How is custom NetSuite work priced?', a: 'Fixed-fee, scoped to the work, with project management included. Scope comes out of a first conversation about what you need, and the quote follows from that.' },
          { q: 'Which integration tools do you work with?', a: 'My integration work covers Celigo, Workato, Box, Concur and Salesforce. Before any integration is built, the direction, frequency, field mapping, middleware and ownership after go-live get written down.' },
          { q: 'Do our SuiteScript 1.0 and 2.0 scripts have to be converted?', a: 'Yes, on one deadline. Oracle states that scripts using SuiteScript 1.0, 2.0 or 2.x will stop working in NetSuite 2028.2, and a script annotated 2.x is a 2.0 script. Not every script deserves converting, because some are inactive or duplicated and some can be replaced by native functionality.' },
          { q: 'Can you work on scripts someone else wrote?', a: 'Usually. Objects deployed as ordinary account customizations can be edited. Code delivered in a managed bundle is controlled by the solution provider that published it and may be locked against editing in your account, so the first step is checking the Managed column in your installed bundle list.' },
          { q: 'Is small work a project or part of a retainer?', a: 'Small scripts and fixes are part of fractional administration. Larger builds are quoted separately as fixed-fee projects, scoped to the work.' },
          { q: 'Who writes the code?', a: 'I do. I scope the work and I do the work, and there are no juniors and no handoffs.' }
        ],
        'netsuite-health-check.md': [
          { q: 'Is the NetSuite Health Check safe? What access do you need?', a: 'Read-only access via a scoped, token-based role. The extraction pulls configuration and metadata only, not transaction data. Nothing in your account is modified, and I remove all access objects when the engagement ends.' },
          { q: 'How long does the NetSuite Health Check take?', a: 'Report within 24 hours. Debrief scheduled with you, usually within the same week.' },
          { q: 'What does the NetSuite Health Check score mean?', a: 'Each assessed area is rated on its worst finding, and the score is the average of those area ratings out of 100, carrying a letter grade. Any Critical finding caps the grade at D and any High finding caps it at C. Areas that cannot be judged from a read-only extraction are excluded from the score and flagged for manual review rather than counted as clean.' },
          { q: 'What if our NetSuite account is clean?', a: 'Then you get documented proof of a well-governed system. Useful for auditors and boards.' },
          { q: 'Do you fix the issues found in the Health Check?', a: 'Yes. The Health Check is the diagnosis. Remediation is scoped separately, and the fee is credited toward it.' },
          { q: 'Does the Health Check work for OneWorld / multi-subsidiary?', a: 'Yes. The assessment runs account wide, so a OneWorld account is covered in the same pass, and the number of subsidiaries does not change the fee.' }
        ],
        'blog/netsuite-bill-capture-email-relay.md': [
          { q: 'What is NetSuite Bill Capture?', a: 'NetSuite Bill Capture is the SuiteApp that scans vendor bills and lets you submit invoices by email or upload. The email submission feature is sometimes called the Email Capture Plugin. Bill Capture reads the sender address of each inbound email to decide whether the submission is allowed.' },
          { q: 'Can you disable the vendor notification emails NetSuite Bill Capture sends?', a: 'Not natively. There is no setting to turn off the confirmation and rejection emails Bill Capture sends back to the original sender. The request is logged in the NetSuite SuiteIdeas portal as enhancement 756799 and has been open since at least 2024. Routing AP email through a relay inbox keeps those notifications away from your vendors.' },
          { q: 'Does the NetSuite Transaction Email Plugin control Bill Capture emails?', a: 'No. Admins often reach for the Transaction Email Plugin to customize or suppress transaction notifications, but it does not cover the confirmation and rejection emails Bill Capture sends on email submissions. Those messages are separate, and there is no supported way to disable them as of mid-2026.' },
          { q: 'Is Bill Capture the same as the NetSuite Email Capture Plugin or Email Plugin?', a: 'The terms get used loosely. The current SuiteApp is Bill Capture, and its email submission option is what many admins call the Email Capture Plugin or simply the Email Plugin. It is different from the Transaction Email Plugin, which is a separate SuiteScript plugin for customizing transaction emails.' },
          { q: 'How do you let any vendor email invoices into NetSuite without pre-registering them?', a: 'Bill Capture only accepts email from sender addresses registered on a vendor record. Routing all AP email through a single relay inbox that forwards to NetSuite means every submission arrives from one approved sender, so you can accept invoices from any vendor without configuring their address first. Keep your downstream approval controls strong, since this removes a layer of access control.' }
        ],
        'blog/netsuite-sow-before-you-sign.md': [
          { q: 'What questions should you ask a NetSuite reseller before signing?', a: 'Challenge every module on the order form: do you have a business process that needs it today, and what does the base platform already do? Confirm each user is licensed at the right level, Full Access versus Employee Center. Get renewal terms in writing, including discount preservation, an annual increase cap, and module-level line-item pricing. Then map everything shown in the sales demo against the actual SOW deliverables, because the delivery team builds from the SOW, not the demo.' },
          { q: 'What is the difference between a NetSuite Full Access and Employee Center license?', a: 'A Full Access license, roughly $99 to $199 per user per month, can run transactions, pull reports, build saved searches, and administer the system. An Employee Center license, around $10 to $25 per user per month, is limited to submitting time and expenses, entering and approving purchase orders, and approving vendor bills. Licensing follows the highest-permission role assigned, so a user with any standard role consumes a full license even if they also have Employee Center.' },
          { q: 'Does the NetSuite discount expire at renewal?', a: 'Usually yes. Initial NetSuite pricing almost always includes a discount structured to expire at the end of the initial term, after which you renew at list price, sometimes with an annual uplift clause on top. Negotiate discount preservation, an increase cap of 3 to 5 percent, and module-level pricing into the renewal terms before you sign, not after.' },
          { q: 'What should a NetSuite implementation SOW include?', a: 'It should define data migration in detail (number of test loads, who owns cleansing, what is in scope, who pays for rework), integrations (direction, frequency, field mapping, middleware, ownership after go-live), role-based training with written materials, post-go-live hypercare (duration, hours, response times, escalation), and documentation as a named deliverable with a handoff date. A two-word line item like "data migration" is a placeholder, not a deliverable.' },
          { q: 'Is the NetSuite sales team the same as the implementation team?', a: 'No. The sales engineers and account executives who sell and demo NetSuite are not the people who implement it. The implementation partner works from the Statement of Work, not the demo or the sales call, so anything that was shown but is not written into the SOW is out of scope. After every demo, write down the specific capabilities you were shown and map them against the SOW deliverables before you sign.' }
        ],
        'blog/netsuite-go-live-readiness-checklist.md': [
          { q: 'How far before go-live should we start readiness checks?', a: 'Readiness is not a task you start near the end, it is a lens you apply from the beginning. In practice, formal go-live planning should begin 8 to 12 weeks before the target date, because that is the runway you need for multiple mock data loads, full testing cycles, a cutover rehearsal, and stakeholder sign-offs. Data migration in particular should start much earlier than that. If you are a few weeks out and still discovering what is not done, the date is the thing that has to move.' },
          { q: 'What is the difference between a go-live readiness checklist and a cutover plan?', a: 'They are related but not the same. The readiness checklist assesses whether the whole solution is ready to launch across every dimension: data, configuration, testing, integrations, security, training, and support. The cutover plan is one specific piece of that: the sequenced runbook of steps to move from the old system to the new one over the launch window. Readiness is the go or no-go question. The cutover plan is how you execute once the answer is go.' },
          { q: 'Who signs off on the go/no-go decision?', a: 'A named decision-maker, agreed in advance, usually the executive sponsor or a steering committee, not the implementation partner. The partner recommends, but the customer owns the call, because the customer lives with the result. The healthiest setup has each readiness dimension signed off by its owner, for example finance signs the data reconciliation, and those sign-offs roll up into the final go/no-go.' },
          { q: 'What is hypercare and how long should it last?', a: 'Hypercare is the period of elevated support right after go-live, when issues get triaged and resolved fast to stabilize operations. Coverage is heaviest in the first 48 to 72 hours and then runs at an elevated level for two to four weeks for most implementations. The important part is the exit: hypercare should end when incident volume has dropped below an agreed threshold and stabilized, not when a fixed number of weeks is up. And hypercare is not a substitute for owning the system, someone on your side needs to carry it forward.' },
          { q: 'Can we go live with open issues?', a: 'Almost always, yes, but only deliberately. No launch happens with a completely empty defect list. The discipline is to triage: separate the issues that are true blockers, meaning they break a critical business process or a control, from the ones that are cosmetic or have a workaround. Blockers stop the launch. Everything else goes live with an owner and a fix date. What you do not do is go live without knowing which is which.' }
        ],
        'blog/netsuite-saved-search-date-formulas.md': [
          { q: 'How do I calculate the number of days between two dates in NetSuite?', a: 'Subtract them. In a saved search Formula (Numeric) field, {today} - {trandate} returns the number of days between the transaction date and today. To measure between two stored fields, subtract one from the other the same way. NetSuite runs on Oracle, where subtracting dates yields a day count directly, so you do not need a function to do it.' },
          { q: 'Why does my date subtraction return decimals?', a: 'Because one of the fields includes a time component. Fields like Date Created store a date and a time, so subtracting them counts the fraction of the current day and returns something like 42.376 instead of 42. Wrap the expression in TRUNC to drop the fraction, as in TRUNC({today} - {datecreated}), or use ROUND({today} - {datecreated}, 0) to round to the nearest whole day.' },
          { q: 'Does DATEDIFF work in a NetSuite saved search?', a: 'No. DATEDIFF is a Microsoft SQL Server function, and NetSuite formulas are evaluated by an Oracle database, which does not have it. The same goes for DATEADD, DATEPART, and GETDATE. To get days between dates in NetSuite you subtract the dates directly, and for the current date you use the keyword {today}.' },
          { q: 'How do I group a saved search by month without writing a formula?', a: 'Use the Function dropdown on the Results tab. Add your date field, set its Function to Month, and set its summary type to Group, then give your amount or count field a Sum or Count summary type. NetSuite rolls every row up into its month with no formula required. The dropdown also offers Quarter, Year, Calendar Week, and Week of Year for date fields.' },
          { q: 'Why am I getting "Invalid Expression" on a date formula?', a: 'The most common cause is a mismatch between the formula field type and what the formula returns. If the formula returns a number, use Formula (Numeric). If it returns a date, use Formula (Date). If it returns text, including anything built with TO_CHAR, use Formula (Text). Choosing the wrong type produces the Invalid Expression error even when the syntax is correct.' }
        ]
      }
      const faqItems = faqByPath[pageData.relativePath]
      if (faqItems) {
        const faqLd = {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          'mainEntity': faqItems.map(item => ({
            '@type': 'Question',
            'name': item.q,
            'acceptedAnswer': { '@type': 'Answer', 'text': item.a }
          }))
        }
        pageData.frontmatter.head.push(
          ['script', { type: 'application/ld+json' }, JSON.stringify(faqLd)]
        )
      }
    }
  },

  themeConfig: {
    logo: { src: '/logo.svg', alt: 'MySuite' },
    siteTitle: false,

    // Services leads, as on any consulting site. Home is the logo, and Contact
    // is the button rendered by theme/Layout.vue, so neither is a text link.
    nav: [
      // Two groups, matching the footer columns: one page per service, then
      // the overview page and its sections. The top-level items are unchanged.
      {
        text: 'Services',
        activeMatch: '^/(about|netsuite-health-check|fractional-netsuite-administrator|netsuite-implementation-support|netsuite-customization|netsuite-advanced-revenue-management)',
        items: [
          {
            text: 'Services',
            items: [
              { text: 'Fractional NetSuite Administration', link: '/fractional-netsuite-administrator' },
              { text: 'Implementation Support', link: '/netsuite-implementation-support' },
              { text: 'Customization & Integrations', link: '/netsuite-customization' },
              { text: 'Advanced Revenue Management', link: '/netsuite-advanced-revenue-management' },
              { text: 'NetSuite Health Check', link: '/netsuite-health-check' }
            ]
          },
          {
            text: 'Practice',
            items: [
              { text: 'Services Overview', link: '/about/' },
              { text: 'How We Work', link: '/about/#how-we-work' },
              { text: 'About Patrick', link: '/about/#patrick' },
              { text: 'Recent Work', link: '/about/#recent-work' }
            ]
          }
        ]
      },
      { text: 'Blog', link: '/blog/', activeMatch: '^/(blog|tags)/' },
      {
        text: 'Tools', activeMatch: '^/tools/',
        items: [
          { text: 'All Tools', link: '/tools/' },
          { text: 'CSV Error Translator', link: '/tools/netsuite-csv-error-translator/' }
        ]
      },
      { text: 'Partners', link: '/partners/' },
      { text: 'Greenlight', link: 'https://greenlightsoftware.io', target: '_blank' }
    ],

    sidebar: false,

    socialLinks: [
      { icon: 'linkedin', link: 'https://www.linkedin.com/in/patrick-olson-pmp/' }
    ],

    // No `footer` key: the footer is theme/components/SiteFooter.vue, mounted
    // through the layout-bottom slot in theme/Layout.vue.

    search: {
      provider: 'local',
      options: {
        disableQueryPersistence: true,
        detailedView: true,
        miniSearch: {
          _splitIntoSections(file) {
            return searchSections(file)
          }
        }
      }
    }
  }
})
