# Operations

## Releases

- Build once in CI, and deploy that exact result. Never build on the production server.
- Keep the previous release on the server. Going back must take one command and less than a minute.
- Switch releases in one step, so no visitor gets files from two releases.
- Check a health address after every deployment, and go back automatically if it fails.
- Separate deployment from release: hide unfinished work behind a setting, and remove the setting afterwards.

## Configuration

- Values that differ between environments come from environment variables ([Twelve-Factor](https://12factor.net/config)). Everything else belongs in code.
- Check all required variables at startup, and stop with a clear message if one is missing.
- Keep development, test and production as similar as possible: same versions, same database type.

## Logs, metrics and alerts

Add these when the first server process runs. A static site needs only an uptime check.

1. **Uptime check** from outside your network.
2. **Structured logs** as JSON to standard output, with a request identifier. The platform stores them.
3. **Error reports** with release version and stack trace.
4. **Metrics** for request rate, errors, duration and resource use.
5. **Traces** when one request passes through several services. Use OpenTelemetry, so you can change vendors.

Alert only when a person must act now, and link the instructions. Remove alerts that people ignore.

## Reliability

- Decide what happens when each external system fails: a cached result, a reduced feature or a clear message.
- Stop accepting requests before shutdown, finish the running ones, then exit.
- Back up data automatically to another location. A backup counts only after a successful test restore. Repeat that test regularly.
- After an incident, record what happened, why, and which automated check now prevents it. Do not look for someone to blame.

## Growth path

Move to the next stage only when a measurement shows that the current one is not enough.

| Stage | Setup                                                          | Typical reason to move on                                |
| ----- | -------------------------------------------------------------- | -------------------------------------------------------- |
| 1     | Static files behind a web server                               | Content or users need server logic                       |
| 2     | One application process and one database on one server         | CPU or memory stays high after optimization              |
| 3     | HTTP cache or CDN in front                                     | Traffic is far away or repeats the same pages            |
| 4     | Database on its own server, background work in its own process | One process slows down the other                         |
| 5     | Several application servers behind a load balancer             | One server is not enough, or its failure is unacceptable |
| 6     | Read replicas, or separate services for specific parts         | A measured bottleneck remains                            |

To keep stage 5 possible, never store sessions, uploads or shared state in the memory or on the disk of the application process.

Load-test before an expected peak, with realistic data volumes.
