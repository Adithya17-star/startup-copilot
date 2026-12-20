# Startup Copilot workspaces

The creation and knowledge tools are shared. Server and model instructions below apply to Full Local Mode.

## Venture Brain

Open a saved venture and choose **Business Knowledge → Open Venture Brain**. Select a node in **Graph** or its equivalent list. **Preview a change** shows dependent work before you approve or cancel. Use **Interview** to answer one question at a time, **Evidence** to inspect contradictory observations and **Timeline** to compare revisions. Approved answers and deferred questions persist locally. Review acknowledgements leave saved work intact. The interview and graph work without Ollama.

The next local server startup applies the transactional schema 5 migration. Use the isolated tests in the [Genesis ledger](GENESIS-IMPLEMENTATION.md) for development. A saved model can remain unavailable when the running Ollama service uses a different model directory.

## Creation Studio

Open a venture, choose **Creation Studio** and create or open a project. Use **Edit layers** or **Expand editor** in supported browsers. Choose a page, then add a Story, FAQ, Steps, Enquiry or Food pilot block. Place it before or after the page’s base content. Use the arrows or drag to swap unlocked blocks within a group. Select a block in the layer list, click its canvas background or tab to its contextual Edit button. Drag this button to swap siblings. Resize the selected block with its right handle or the width slider. Save a version before leaving. See the [Genesis ledger](GENESIS-IMPLEMENTATION.md) for coverage and remaining work.

**Food pilot** adds a fictional BiteRoute menu. Edit one row per dish using `Kitchen | Cuisine | Dish | Veg or Non-veg | Rupee price`. Test filters, quantities and coupon PILOT10. The WhatsApp option only drafts text. App checkout and tracking are simulations. Enquiry validation sends nothing. Review all public fields before exporting. Extract the entire ZIP including the studio artwork folder, then open index.html. Keep relative paths intact when editing the files. Basket quantities can persist when the exported site has browser storage access.

For saved projects, choose which copy AI can replace, generate, then review the changes and approve or discard. The first generation saves directly. Custom blocks and design choices remain under founder control.

In **Edit layers**, open **Design assistant** and try **Suggest for this journey**. It uses the venture offering, audience and business model locally. You can also choose a direction, use keyword rules or ask a connected local model for a design proposal. Review the canvas, deselect changes to exclude them and choose **Apply selected** or **Reject plan**. Save a version to keep approved changes. Older layouts remain available through existing versions.

Choose **New industry demo** in Creation Studio for a separate fictional starter. Under **Edit layers**, use **Manage navigation** for custom pages, then add Grid blocks and assign other blocks to them using Container. Edit unlocked block headings on the canvas and leave the heading to apply changes. Gallery accepts local JPEG, PNG and WebP uploads. Browser draft recovery is local to the device and origin. Save a version for durable venture history. Keep private information out of published fields and images.

## Saved ventures

Run the local API even when using worksheets without Ollama. Open **Manage ventures** on the Studio venture panel, or use search or Ctrl/Cmd+K. Choose **New venture** to start a separate project, even with the same idea. Opening a new idea saves it immediately. Changing the original idea creates a separate venture. Use **Apply brief** to persist edits. The browser remembers the last active venture ID per origin and model preferences.

Search by display name in Active or Archived. Renaming overrides the displayed name independently of the business brief. The latest run status describes one generation attempt. Switching is disabled during generation. Archive retains history and closes the current venture if selected. Restore returns it to Active. Permanent deletion is available only from Archived and requires typing DELETE. This removes the venture, all brief revisions and all runs from the local database. Independent backups and exported files are unaffected.

## Business Knowledge

Open **Business Knowledge** in the workspace to review founder information, pending proposals, confirmed decisions and unresolved questions. Edit a topic to see which modules use it. Clear the value to mark it unknown. Changes to shared brief fields appear in both views. Save or cancel an open edit before changing the other view.

Only eligible proposals can become founder decisions through confirmation. Customer needs and pricing experiments require independent review. Record findings directly in the relevant field. Confirming a planned capability still leaves it planned. The app does not verify customer demand, credentials or product availability.

Schema version 4 adds workspace history and generation provenance. Version 3 backfills venture-scoped knowledge snapshots from historical briefs. Earlier AI runs retain their original results with an untracked knowledge revision. New runs record the shared revision and cannot publish results against a superseded revision. The first server startup applies migrations transactionally. Back up your database before upgrading.

The local server owns one SQLite file at `~/.startup-copilot/ventures.sqlite`. Stop the server before copying the entire folder for backup. Only one server can own the file at a time. If startup fails, check permissions, locks and version compatibility. Preserve the original file and journals. The database is local and unencrypted. Anyone with access to the local account or API can read ventures. Keep secrets out of ideas and briefs.

The server appends brief revisions and generation attempts. The latest successful result remains available when a later attempt fails. Earlier drafts are marked after a brief change. A server restart marks unfinished attempts interrupted without retrying. A refreshed browser opens the Studio and can reopen the latest saved results.

- GET and POST `/api/ventures` list summaries and create a venture from an idea.
- POST `/api/ventures/:id/manage` accepts the latest updatedAt and action (rename with name, archive, restore, or delete with matching confirmId). A concurrent change or running generation returns HTTP 409.
- GET `/api/ventures/:id` loads the current brief, latest successful results and latest activity per module.
- GET `/api/ventures/:id/knowledge` returns the current revision, facts and proposals. Append a revision number to retrieve the corresponding historical facts.
- POST `/api/ventures/:id/knowledge` requires the current revision and either a field edit (set or confirm with key and value) or a proposal review (accept or reject with proposalId).
- POST `/api/ventures/:id/brief` accepts the expected revision and complete fields.
- POST `/api/generate/:section` with id (request ID), ventureId, revision and settings runs validation and saves one module atomically. The Studio submits all eight sequentially. Legacy idea-based calls remain stateless.
- GET `/api/ventures/:id/results/:section` reads a module. Clients cannot upload arbitrary generated output. A stale revision returns HTTP 409.
