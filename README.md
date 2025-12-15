[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/r4x5M2S-)
[![Open in Codespaces](https://classroom.github.com/assets/launch-codespace-2972f46106e565e64193e422d61a12cf1da4916b45550586e14ef0a7c637dd04.svg)](https://classroom.github.com/open-in-codespaces?assignment_repo_id=21374595)
# CircleStrategy project
website deployed: https://circlestrategy.net/
# What we did
- We used React/TypeScript, CSS, HTML, Bootstrap for nav, and DjangoREST for backend.
- npm run build for the frontend instead of using as per approval.
- OpenAI key used for post summaries and finding locations -> see disclaimer for integration in py files because they caused issues for a long time.
- Server info requirement is met, though there was a bit of confusion if that should be shown, if user should be able to see it(we show it  on /server_info/).
- Deployment done on GCP and Docker (build, run on port 8080, and push), Artifact registry for Docker push stuff, SQL Cloud Postgres, Instance template, managed instance templates, load balancer, SSL, DNS, and reload for healthy instances. Note: there are 2-3 managed instances for 2+ VM.
- nginx and gunicorn are used kind of
- note: we use a higher version of request since there were some issues that are new
- not very safe because of .env, but it was a trick we had to follow of adding .env (we were having this issue for a while due to rate limit and other issues).
- Also for location sharing, we made up a hack where users can see others' coordinates and timestamps with the idea of creating a simulation/hack of location sharing which all users can view to check in on their "network."
- and it works :)
  
# our google cloud proj id
Projectid= circle-connect-480903

# side notes (from dev)
This project challenged us with OpenAI and React/TypeScript integrations, which was fun, though we are late in submitting it by 2 days due to challenges faced. I learned a lot!
