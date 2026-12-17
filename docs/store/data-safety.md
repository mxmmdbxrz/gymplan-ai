# Google Play "Data safety" form — suggested answers

Play Console → App content → Data safety.

## Version 1 (no AI server): answer this

- **Does your app collect or share any of the required user data types?** No.
- That's all: with "No", Google skips the rest of the form and shows "No data collected" on the store page.
- Why it's true: workouts, body data, food, photos and reminders stay on the phone. The only network use is loading
  exercise demo pictures from GitHub, which sends no user data.

## Later, when the AI server is switched on

Update the form to the answers below **before** releasing that version.

**Does your app collect or share any of the required user data types?** Yes (only for the AI features).

**Is all of the user data collected by your app encrypted in transit?** Yes (the AI server runs on HTTPS).

**Do you provide a way for users to request that their data is deleted?** Yes: data lives on the device;
Settings → Delete all my data. The server does not keep personal data.

| Data type | Collected | Shared | Ephemeral processing | Required / optional | Purpose |
|---|---|---|---|---|---|
| Health and fitness → Fitness info (training and food summary sent with coach messages) | Yes | No* | Yes | Optional | App functionality |
| Messages → Other in-app messages (coach chat) | Yes | No* | Yes | Optional | App functionality |
| Photos and videos → Photos (meal photo in the food calculator) | Yes | No* | Yes | Optional | App functionality |
| App info and performance | No | | | | |
| Device or other IDs (random install ID for the daily AI limit) | Yes | No | Yes | Optional | Fraud prevention, security |
| Location, contacts, financial info, personal identifiers | No | | | | |

\* Anthropic processes these as a service provider on our behalf. Google does not count data sent to a service provider
as "shared".

**Progress photos, workouts, food diary:** stay on the device only. Google's definition of "collected" covers data that
leaves the device, so these are not declared.
