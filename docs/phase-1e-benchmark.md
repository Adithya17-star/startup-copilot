# Phase 1E local generation baseline

The cinematic Founder Studio and corrected section schemas were tested with one sequential run through the Fastify handlers and local Ollama. The model was `qwen3:4b` in Balanced mode with thinking disabled, temperature zero and a 120-second deadline per section.

> I want to start a food delivery business in Vijayawada with ₹2 lakh, but I have no business experience. I want to partner with local restaurants and launch a profitable business within six months.

All eight sections finished with `stop` on the first attempt and passed structural and numerical checks. No repairs, truncations, timeouts or thinking output were observed. Wall time was 153.77 seconds including request overhead. One run establishes a comparison point only.

| Section | Generation seconds | Input tokens | Output / budget | Content review |
|---|---:|---:|---:|---|
| Pitch | 17.83 | 248 | 162 / 400 | Repeated “No business experience” as a differentiator. Kitchen capacity was an untested assumption. |
| Market | 20.67 | 271 | 116 / 450 | Students and local food enthusiasts were plausible segments without local demand evidence. |
| Product | 20.24 | 251 | 119 / 600 | A limited menu suited a manual pilot. Both suggestions called delivery orders a revenue stream without explaining margins. |
| Roadmap | 22.50 | 232 | 142 / 500 | Five restaurants, 200 orders and a capacity question about 100 orders per hour lacked feasibility evidence. These were proposals, not achieved results. |
| Technology | 21.56 | 229 | 134 / 450 | Zoho CRM and Google Forms supported a simple pilot. Suitability, integrations and costs remained unverified. |
| Finance | 19.32 | 276 | 103 / 600 | Assumed reusable packaging. The deterministic worksheet preserved ₹2,00,000 capital and unknown revenue. Break-even and six-month profitability remained unresolved. |
| Go-to-Market | 19.64 | 249 | 113 / 450 | Listed the founder as a partner and manual orders as an acquisition channel. |
| Website | 11.85 | 169 | 66 / 500 | Switched to busy parents, claimed certified chefs and invited app downloads despite a manual pilot. Do not publish this copy without verification. |
| Total | | 1,925 | 955 / 3,950 | |

The consistency checker reported no conflicts. It excludes Website and checks a limited set of phrases. Manual review found customer drift, unsupported claims and a mismatch between proposed throughput and manual operations. Structural validity alone cannot establish commercial feasibility.

The qualitative review averaged 46.25/100 across the eight sections, considering relevance, role accuracy, repetition, grounding and consistency. In table order the scores were 4, 6, 5, 5, 6, 5, 4 and 2 out of 10. These are subjective ratings.

The checkpoint passed 58 automated tests, six browser test results including the parent test, TypeScript, ESLint and the production build. Browser regressions used a mock provider separately from the live benchmark.
