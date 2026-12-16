# Features

## Influence Index

The homepage is a portrait directory of people who shaped industries,
institutions, and culture. Search matches words across names, roles, biography,
ideas, tags, quotes, and milestones, ignoring case, accents, apostrophe style,
punctuation, and extra spaces. An empty result names the search and field that
produced it. Field filters
combine with search; sorting uses first milestone, surname, or newest milestone.
The `/` key focuses search outside editable controls. Directory filters are local
page state, not shareable URL state.

Profiles present ideas, motivations, impact, sourced quotes and fun facts, career
milestones, related profiles, and field notes. Their source list combines and
deduplicates the profile's source URLs.

Field notes connect profiles through a shared problem and a reflection prompt.
The timeline orders all milestones by year, groups early dates by century and
modern dates by decade, and filters by field. Approximate dates are marked;
pre-common-era dates use BCE.

Comparison displays two profiles side by side. The `left` and `right` slug query
parameters preserve the selection for reloads and sharing. Slugs that differ only
in case or surrounding spaces redirect to the canonical lowercase URL. Missing
slugs fall back to valid defaults; unknown or repeated ones also fall back, with a
notice naming the value and the profile shown instead. The view compares editorial content; it does
not rank people or calculate an influence score.

Portraits are generated editorial illustrations; ancient portraits are artistic
reconstructions. Quotes and fun facts link to sources. Automated integrity checks
validate structure and references, not the truth or completeness of the writing.

## Navigation And Appearance

The masthead links to People, Themes, Timeline, and Compare. The footer and byline
link to About. A skip link moves keyboard focus to the reading area. The app uses
a dark editorial theme, adapts to narrow screens, and has no theme toggle.

Content is repository-authored and available without an account. No CMS,
database, or external content API is required. Adding content requires a rebuild.
The former Library, one-pagers, and PDF templates have been retired.
