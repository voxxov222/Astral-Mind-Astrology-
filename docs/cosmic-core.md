# Cosmic core integration
The calculation observatory is available at /calculation-engine and through the global HUD. It runs locally in the browser and does not use Gemini. The existing AI-generated chart remains a legacy feature and is not certified by this module.
- Pythagorean: direct digit-sum life path, A–Z cycles 1–9, A/E/I/O/U vowels, Y consonant, preserves 11/22/33. Name components and core metrics are distinct.
- Chaldean: standard 1–8 letter map, compound total retained, digital root computed; 11/22/33 sightings are not automatically primary master numbers. No forced correlations.
- Historical time: user supplies explicit UTC offset; optional IANA zone is checked against runtime TZDB. For reproducibility across runtimes use a pinned TZDB and record its version; current implementation reports runtime zone validation.
- Astronomy: Astronomy Engine 2.1.19, apparent geocentric ecliptic longitude of date plus observer-specific equatorial/horizon coordinates. Geocentric longitude does not depend on birth location. Fixed aspect orbs; not a complete natal chart. No fabricated houses or lunar nodes.
- Zod validates result structure, arithmetic chains and graph reference integrity. Symbolic interpretations are a separate schema and never calculated as physical traits. No AI inference in core.
- Run npm ci, npm run test:cosmic-core, npm run build. The PR has not been executed in production. Add independent reference values for all planets and verify browser integration before merging.
- Public fixtures omit the full personal identity; the example birth instant is covered with a synthetic name. A private local test may use the user's full supplied name.
- Next: migrate legacy chart consumers to the new chart contract, add verified geocoding and UTC offset selection, then connect Gemini solely to interpretation with provenance. Do not pass unsupported chart fields as verified.
