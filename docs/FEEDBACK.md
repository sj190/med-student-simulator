# Player feedback

A speech-bubble button in the top-right corner (left of the sound button) opens a short form (also "Send feedback" in the pause menu):
- **Type:** something is broken, medical content looks wrong, idea, or other.
- **Message.**
- **Email:** optional.
- **Where the player is:** sent unless the player unticks it. It covers the floor, the open case and question, the game version, the save mode, and the browser.

Reports go to a Google Form. Each report becomes a row in a Google Sheet, and Google can email you when one arrives.

Code: `src/ui/FeedbackForm.ts` (button and form) and `src/systems/feedback.ts` (the details and sending).
Texts: `content/dialogue/ui.json` → `feedback`. Setting: `content/settings.json` → `feedback.formLink`.
While `formLink` is empty, the button is hidden on the public game (and shown while developing).

## Setting up the Google Form (once, about 5 minutes)
1. Go to forms.google.com and start a **Blank form**. Name it, for example "Med Student Simulator feedback".
2. Add four questions, in any order:
   - **Type**: Short answer
   - **Message**: Paragraph
   - **Email**: Short answer
   - **Details**: Paragraph

   Leave them all optional.
3. In **Settings → Responses**, keep these **off**: "Collect email addresses", "Limit to 1 response", and anything that requires
   signing in. The game sends reports without a Google sign-in, and the form would refuse them otherwise.
4. In the **Responses** tab:
   - Click **Link to Sheets** to get a spreadsheet of reports.
   - In the ⋮ menu, turn on **Get email notifications for new responses**.
5. In the ⋮ menu at the top right of the form editor, choose **Get pre-filled link**.
   - Type the words `TYPE`, `MESSAGE`, `EMAIL` and `DETAILS` into the matching questions.
   - Click **Get link**, then **Copy link**.
6. Paste the link into `content/settings.json` → `feedback.formLink`, or send it to Claude. Then build and publish.
   `npm run validate` checks the link.

The link only tells the game where to send reports. It's fine in the public repo, but anyone who has
it could send a response. If spam ever shows up, make a new form and swap the link.

## Changing the form later
The question names in the form don't matter. The game finds each field by the word you typed into the
pre-filled link. After adding, removing or recreating questions, make a new pre-filled link and paste it again.
