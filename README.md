# Introduction to Metrics, Logs, Traces and Profiles in Grafana

![Introduction To MLTP Architecture Diagram](images/Introduction%20to%20MLTP%20Arch%20Diagram.png)

This readme has the following sections:

- [Introduction to Metrics, Logs, Traces and Profiles in Grafana](#introduction-to-metrics-logs-traces-and-profiles-in-grafana)
  - [History](#history)
  - [Prerequisites](#prerequisites)
  - [Overview](#overview)
  - [Running the Demonstration Environment](#running-the-demonstration-environment)
    - [Using Grafana Cloud for Observability (Optional)](#using-grafana-cloud-for-observability-optional)
    - [OpenTelemetry Collector (Optional)](#opentelemetry-collector-optional)
  - [Upgrading an existing environment](#upgrading-an-existing-environment)
    - [PostgreSQL data](#postgresql-data)
    - [Images and source changes](#images-and-source-changes)
    - [Custom configuration](#custom-configuration)
    - [Dependency lock files](#dependency-lock-files)
  - [Services](#services)
    - [Grafana](#grafana)
    - [Mimir](#mimir)
    - [Loki](#loki)
    - [Tempo](#tempo)
    - [Pyroscope](#pyroscope)
    - [k6](#k6)
    - [Faro Web SDK](#faro-web-sdk)
    - [Beyla](#beyla)
    - [Grafana Alloy](#grafana-alloy)
      - [Metrics Generation](#metrics-generation)
      - [Flow and River Configuration](#flow-and-river-configuration)
  - [Microservice Source](#microservice-source)
  - ["NoQL" Exploration](#noql-exploration)
  - [Grafana Cloud](#grafana-cloud)
  - [Using the OpenTelemetry Collector](#using-the-opentelemetry-collector)
    - [Running the Demonstration Environment with OpenTelemetry Collector](#running-the-demonstration-environment-with-opentelemetry-collector)
  - [Span and service graph metrics generation](#span-and-service-graph-metrics-generation)
  - [Smoke tests](#smoke-tests)
  - [Kubernetes smoke test](#kubernetes-smoke-test)

## History

This was originally the companion repository to a series of presentations over the [three pillars of
observability within Grafana](https://grafana.com/blog/2022/04/01/get-started-with-metrics-logs-and-traces-in-our-new-grafana-labs-asia-pacific-webinar-series/). Whilst that series is now over a year old, we have kept this repository up-to-date with the latest versions of our products and added more functionality as our products have grown.

It is presented as a self-enclosed Docker sandbox that includes all of the components required to run on a local machine and experiment with the products provided.

Since the original series, this repository has seen its use grow. Whilst we still highly recommend everyone to sign up for a Grafana Cloud account, this repository exists as an easy way to get started with Grafana's offerings in a non-cloud, local-based setup. In addition, you can use this setup to experiment with configuration settings on those offerings.

You can also send data from the example microservice application to Grafana Cloud products.

> [!NOTE]
> This repository ships a full demo: a sample microservice application (the "Mythical Beasts" services) and a load generator, alongside the complete observability stack, so you can explore metrics, logs, traces and profiles with data flowing out of the box.
>
> If you only need an observability backend to send your own application's OpenTelemetry data to, use [`grafana/docker-otel-lgtm`](https://github.com/grafana/docker-otel-lgtm) instead. It bundles the OpenTelemetry Collector, Prometheus, Tempo, Loki, Pyroscope and Grafana into a single container, with no sample application. Reach for it when you have an instrumented app of your own and just want a quick local backend; use this repository when you want a ready-made end-to-end demo.

## Prerequisites

The following demonstration environment requires:
* [Docker](https://www.docker.com/products/docker-desktop/)
* [Docker Compose (if not using a version of Docker that has it inbuilt)](https://docs.docker.com/compose/install/)

## Overview
The demos from this series were based on the application and code in this repository, which includes:

* Docker Compose manifest for easy setup.
* Four-service application:
  * A service requesting data from a REST API server.
  * A REST API server that receives requests and utilises a Database for storing/retrieving data for those requests.
  * A recorder service for storing messages to an AMQP bus.
  * A Postgres Database for storing/retrieving data from.
  * A React-based frontend web interface for managing the REST API server.
* k6 service running a load test against the above application.
* Tempo service for storing and querying trace information.
* Loki service for storing and querying log information.
* Mimir service for storing and querying metric information.
* Pyroscope service for storing and querying profiling information.
* Beyla services for watching the four-service application and automatically generating signals.
* Grafana service for visualising observability data.
* Grafana Alloy service for receiving traces and producing metrics and logs based on these traces.
* A Node Exporter service to retrieve resource metrics from the local host.

## Running the Demonstration Environment

Docker Compose will download the required Docker images, before starting the demonstration environment. The pre-built microservice images are pulled from the GitHub Container Registry (`ghcr.io/grafana/intro-to-mltp`); see [Microservice Source](#microservice-source) for details. These images are no longer published to Docker Hub.

In the following examples, the in-built `compose` command is used with a latest version of Docker (for example, `docker compose up`). If using an older version of Docker with a separate Docker Compose binary, ensure that `docker compose` is replaced with `docker-compose`.

Data will be emitted from the microservice application and be stored in Loki, Tempo, and Prometheus. You can login to the Grafana service to visualize this data.

To execute the environment and login:

1. Start a new command-line interface in your Operating System and run:
   ```bash
   docker compose up
   ```
2. Login to the local Grafana service at http://localhost:3000/.

   *NOTE:* This assumes that port 3000 is not already in use. If this port is not free, edit the `docker-compose.yml` file and alter the line
   ```
   - "3000:3000"
   ```
   to some other host port that is free, for example:
   ```
   - "3123:3000"
   ```
3. Access the service frontend at http://localhost:3001/ to interact with the data management interface. This will produce Faro session telemetry.
4. Navigate to the [MLT dashboard](http://localhost:3000/d/ed4f4709-4d3b-48fd-a311-a036b85dbd5b/mlt-dashboard?orgId=1&refresh=5s).
5. Explore the data sources using the [Grafana Explorer](http://localhost:3000/explore?orgId=1&left=%7B%22datasource%22:%22Mimir%22,%22queries%22:%5B%7B%22refId%22:%22A%22%7D%5D,%22range%22:%7B%22from%22:%22now-1h%22,%22to%22:%22now%22%7D%7D).

The [pre-provisioned dashboards](grafana/definitions/mlt.json) demonstrates a [RED (Rate, Error, Duration)](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/) overview of the microservice application, where almost all metrics are being generated via trace spans. The dashboard also provides an example of logging.

[Data links](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-data-links/), [exemplars](https://grafana.com/docs/grafana-cloud/data-configuration/traces/exemplars/), and logs are utilized to allow jumping from the dashboard to a Grafana Explore page to observe traces, metrics, and logs in more detail.

The following sections are a brief explanation of each of the most important provided components.

### Using Grafana Cloud for Observability (Optional)

You can swap out the local Observability Stack and instead use Grafana Cloud.

Read the [Using Grafana Cloud Hosted Observability](#Grafana-Cloud) section below to use this environment instead.

### OpenTelemetry Collector (Optional)

You can swap out the Grafana Alloy for the OpenTelemetry collector using an alternative configuration.

Read the [Using the OpenTelemetry Collector](#Using-the-OpenTelemetry-Collector) section below to use this environment instead.

## Upgrading an existing environment

Run the following commands from the repository root. If your database uses an older PostgreSQL major version, migrate its data before updating the image.

### PostgreSQL data

The Kubernetes manifest moves from PostgreSQL 14.5 to 18.6. A persistent volume claim (PVC) retains database files between pods. PostgreSQL 18 cannot open PostgreSQL 14 database files.

The Compose manifests move from PostgreSQL 18.4 to 18.6. Existing PostgreSQL 18 data does not need a major-version migration for this update.

If you start PostgreSQL 18 against an existing PostgreSQL 14 data directory, it exits with an error like this:

```text
FATAL:  database files are incompatible with server
DETAIL:  The data directory was initialized by PostgreSQL version 14, which is not compatible with this version 18.6 (Debian 18.6-1.pgdg13+2).
```

Kubernetes restarts the failing container and can report `CrashLoopBackOff`. Changing the image, mount path, or `PGDATA` does not upgrade the database files.

To retain the data:

1. Stop the application services to prevent writes. Keep the old PostgreSQL server running.
2. Export the database with `pg_dumpall` and test a restore into a separate PostgreSQL 18 instance.
3. Stop the old PostgreSQL server. Keep its PVC intact for rollback.
4. Start PostgreSQL 18 with a new PVC and restore the export.
5. Point the application at the restored database and make sure that the stored beast names remain available.

Follow the [PostgreSQL major-version upgrade instructions](https://www.postgresql.org/docs/18/upgrading.html) for dump/restore details or the `pg_upgrade` alternative. For upgrades from older Compose checkouts, also follow the [PostgreSQL Docker image guidance](https://hub.docker.com/_/postgres). PostgreSQL 18 changes the default data layout, and the current Compose manifests mount the volume at `/var/lib/postgresql`.

If you do not need the existing demo data, you can start with an empty database volume or PVC instead. Delete the old database volume or PVC only if you intend to discard its data. Deleting it permanently removes the stored beast names. Do not use `docker compose down -v` for a routine upgrade. It deletes all named volumes for the selected Compose project.

### Images and source changes

After any required database migration, pull the updated images and recreate the containers:

```bash
docker compose pull
docker compose up -d
```

For the OTel variant, add `-f docker-compose-otel.yml` to both commands. For the Cloud variant, add `-f docker-compose-cloud.yml` to both commands. `docker compose restart` keeps the existing containers and does not apply new images or changed environment variables.

The manifests use pre-built application images from GHCR. The [image publication workflow](.github/workflows/publish-and-deploy-images.yaml) updates them after source changes reach `main`. Changing a local checkout or opening a pull request does not publish replacement images. Pull the application images after publication to use the updated dependencies.

To test unpublished source changes, run the [smoke test](#smoke-tests). It builds all four application images from your checkout without publishing them. Do not use `source/build-source.sh` for local-only testing. That script builds and publishes images with `--push`.

### Custom configuration

If you maintain your own Compose overrides, update the Grafana and k6 environment variables below. The repository manifests already use these replacements.

Replace `GF_INSTALL_PLUGINS` with `GF_PLUGINS_PREINSTALL_SYNC` to keep plugin installation synchronous. Grafana reports a deprecation warning for the old variable.

Replace `K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true` with `K6_FEATURES=native-histograms`. If you already set `K6_FEATURES`, add `native-histograms` to its comma-separated feature list. k6 reports `Legacy env var detected, use --features or K6_FEATURES instead` for the old variable. These deprecated variables currently produce warnings rather than prevent startup.

### Dependency lock files

Both application Dockerfiles use `npm ci`. If you change dependencies, run `npm install` in the affected service directory. Include both `package.json` and `package-lock.json` in the update.

If the manifest and lock file disagree, the Docker build stops with an error like this:

```text
npm error code EUSAGE
npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing.
```

Update the lock file before rebuilding. Do not switch the Dockerfile back to `npm install` to bypass this error. The lock file keeps builds on the dependency versions that the tests use.

## Services
### Grafana

Grafana is a multi-platform open source analytics and interactive visualisation web application. For more details about Grafana, read the [documentation](https://grafana.com/docs/grafana/latest/).

The Grafana service is described in the `grafana` section of the [`docker-compose.yml`](docker-compose.yml) manifest.

The Docker Compose manifest:
* Mounts two repository directories to provide pre-provisioned data sources for data (`grafana/definitions`, `grafana/provisioning`).
* A [pre-provisioned dashboard](grafana/definitions/mlt.json) for correlating metrics, logs and traces.
  * The dashboard uses metrics from span traces to provide RED (Rate/Error/Duration) signals.
  * Data links are built into Grafana panels to pre-populate TraceQL queries based on the data. These act as an initial guide for digging into more detailed trace queries by extending the TraceQL.
* Exposes port `3000` for local login.
* Enables two Tempo features, namely span search and service graph support.

The updated `topnav` navigation within Grafana is enabled. If you wish to default back to the old UI, remove the `topnav` feature flag in the `GF_FEATURE_TOGGLES_ENABLE` environment variable for the `grafana` service in the [`docker-compose.yml`](docker-compose.yml) manifest.

### Mimir

Mimir is a backend store for metrics data from various sources. For more details about Mimir, read the [documentation](https://grafana.com/docs/mimir/latest/).

The Mimir service is described in the `mimir` section of the [`docker-compose.yml`](docker-compose.yml) manifest.

The configuration file ([`mimir/mimir.yaml`](mimir/mimir.yaml)):
* Configures a single service container acting as all relevant microservices.
* Stores the metrics data in-container (this will be lost on container deletion).

In addition to the scraped metrics, the Mimir service also receives remotely written metrics from the Tempo service, which derives metrics from incoming trace spans.

[This example](http://localhost:3000/explore?left=%7B%22datasource%22:%22mimir%22,%22queries%22:%5B%7B%22datasource%22:%7B%22type%22:%22prometheus%22,%22uid%22:%22mimir%22%7D,%22exemplar%22:true,%22expr%22:%22histogram_quantile%280.95,%20sum%28rate%28mythical_request_times_bucket%5B15s%5D%29%29%20by%20%28le,%20beast%29%29%22,%22interval%22:%22%22,%22refId%22:%22A%22%7D%5D,%22range%22:%7B%22from%22:%22now-5m%22,%22to%22:%22now%22%7D%7D&orgId=1) of the Mimir data source shows a histogram with [exemplars](https://grafana.com/docs/grafana-cloud/data-configuration/traces/exemplars/) (links to relevant traces). The example is available once the system is running and has collected enough data.

### Loki

Loki is a backend store for long-term log retention. For more details about Loki, read the [documentation](https://grafana.com/docs/loki/latest/).

The Loki service is described in the `loki` section of the [`docker-compose.yml`](docker-compose.yml) manifest.

Loki's default configuration is used, and as such no custom configuration file is bound to the container (unlike Mimir and Tempo).

[This example](http://localhost:3000/explore?left=%7B%22datasource%22:%22loki%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22expr%22:%22%7Bjob%3D%5C%22mythical-beasts-requester%5C%22%7D%20%7C%20logfmt%20%7C%20http_method%20%3D%20%5C%22POST%5C%22%20and%20__error__%3D%5C%22%5C%22%22,%22queryType%22:%22range%22,%22datasource%22:%7B%22type%22:%22loki%22,%22uid%22:%22loki%22%7D,%22editorMode%22:%22code%22,%22range%22:true,%22instant%22:true%7D%5D,%22range%22:%7B%22from%22:%22now-5m%22,%22to%22:%22now%22%7D%7D&orgId=1) shows the Loki data source using LogQL.

The microservices application sends its logs directly to the Loki service in this environment, via its REST API. There is the potential to switch this to the [Loki Docker driver](https://grafana.com/docs/loki/latest/clients/docker-driver/), if desired. To do so, follow the instructions for the driver, and then remove the three occurrences of:
```
- LOGS_TARGET=http://loki:3100/loki/api/v1/push
```
in the [`docker-compose.yml`](docker-compose.yml) manifest for the `mythical-receiver`, `mythical-server` and `mythical-recorder` services. This will instead force the microservices to output logs to `stdout` which will be picked up by the Loki Docker driver.

### Tempo

Tempo is a backend store for longterm trace retention. For more details about Tempo, read the [documentation](https://grafana.com/docs/tempo/latest/).

The Tempo service is described in the `tempo` section of the [`docker-compose.yml`](docker-compose.yml) manifest.

The Tempo service imports a configuration file ([`tempo/tempo.yaml`](tempo/tempo.yaml)) that initialises the service with some sensible defaults as well as allowing the receiving of traces in a variety of different formats.

Tempo is also configured to generate metrics from incoming trace spans as part of it's configuration. As such, this no longer occurs via Grafana Alloy (although the original configuration for the Alloy to carry this out has been left in the Alloy configuration file as a guide).

For an example of a simple search, look at the Explorer page using the Tempo data source, [here](http://localhost:3000/explore?orgId=1&left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22datasource%22:%7B%22type%22:%22tempo%22,%22uid%22:%22tempo%22%7D,%22queryType%22:%22traceqlSearch%22,%22limit%22:20,%22filters%22:%5B%7B%22id%22:%224ad1d67f%22,%22operator%22:%22%3D%22,%22scope%22:%22span%22%7D,%7B%22id%22:%22service-name%22,%22tag%22:%22service.name%22,%22operator%22:%22%3D%22,%22scope%22:%22resource%22,%22value%22:%5B%22mythical-server%22%5D,%22valueType%22:%22string%22%7D,%7B%22id%22:%22min-duration%22,%22tag%22:%22duration%22,%22operator%22:%22%3E%22,%22valueType%22:%22duration%22,%22value%22:%22100ms%22%7D%5D%7D%5D,%22range%22:%7B%22from%22:%22now-1h%22,%22to%22:%22now%22%7D%7D). **Note:** Native searches no longer exist, and these are interpreted as TraceQL before execution. See the bottom of the search panel to show the equivalent TraceQL

[This example](http://localhost:3000/explore?orgId=1&left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22datasource%22:%7B%22type%22:%22tempo%22,%22uid%22:%22tempo%22%7D,%22queryType%22:%22traceql%22,%22serviceName%22:%22mythical-requester%22,%22minDuration%22:%22100ms%22,%22limit%22:20,%22query%22:%22%7B%20.service.name%20%3D%20%5C%22mythical-server%5C%22%20%26%26%20duration%20%3E%20100ms%20%7D%22%7D%5D,%22range%22:%7B%22from%22:%22now-1h%22,%22to%22:%22now%22%7D%7D) uses the same parameters as above, but in TraceQL (a fully featured tracing query language).

For an example of the mini-APM table and Service Graphs, use the 'Service Graph' tab [here](http://localhost:3000/explore?orgId=1&left=%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22datasource%22:%7B%22type%22:%22tempo%22,%22uid%22:%22tempo%22%7D,%22queryType%22:%22serviceMap%22%7D%5D,%22range%22:%7B%22from%22:%22now-1h%22,%22to%22:%22now%22%7D%7D).

Traces are instrumented using the OpenTelemetry SDK, more details on which can be found [here](https://opentelemetry.io/docs/).
### Pyroscope

Pyroscope is a continuous profiling backend store.

The Pyroscope service is embedded in Grafana Alloy.

Pyroscope scrape [pprof](https://github.com/google/pprof) based profiles from the Mythical microservices. It uses the [Pyroscope NodeJS](https://github.com/grafana/pyroscope-nodejs) bindings in source instrumentation.

Samples are sent to Grafana Alloy, which receives all incoming profile samples and then writes them to the Pyroscope service.

You can see an example of profiling in action once the system is running by using the Explorer to visualise the profiles stored [here](http://localhost:3000/a/grafana-pyroscope-app/explore?searchText=&panelType=time-series&layout=grid&hideNoData=off&explorationType=all&var-serviceName=mythical-server&var-profileMetricId=process_cpu:cpu:nanoseconds:cpu:nanoseconds&var-spanSelector=&var-dataSource=pyroscope&var-filters=&var-filtersBaseline=&var-filtersComparison=&var-groupBy=).

### k6

k6 is a load testing suite that allows you to synthetically load and monitor your application. For more details about k6, read the [documentation](https://k6.io/docs/).

The k6 service is described in the `k6` section of the [`docker-compose.yml`](docker-compose.yml) manifest.

The k6 service uses the script ([`k6/mythical-loadtest.js`](k6/mythical-loadtest.js)) to define the tests that it should run. These are currently a `GET`, `POST` and `DELETE` set of tests on the application's API endpoints.

k6 can run one of more VU (Virtual Users) concurrently, to simulate parallel load on the application. Currently, the number of VUs is set to 1, although this may be changed by altering the value for the `K6_VUS` environment variable in the relevant Docker Compose YAML file.
**Note:** The higher the number of VUs executing, the higher the load on the machine running the Docker Compose sandbox, as this will transfer a significant amount of data. You may find tests being throttled if you ramp this number up without enough resource/bandwidth.

k6 will generate [metrics](https://k6.io/docs/using-k6/metrics/) about the tests that it carries out, and will send these to the running Mimir instance. These metrics can then be used to determine the latencies of endpoints, number of errors occurring, etc. The official Grafana dashboard for k6 is included, and once the sandbox is running, may be found [here](http://localhost:3000/d/01npcT44k/official-k6-test-result?orgId=1&refresh=10s).

### Faro Web SDK

The Faro Web SDK is a Grafana component that collects observability telemetry from within a web application and emits it to a relevant collector. This can be the likes of Grafana Alloy or directly to Grafana Cloud's Frontend endpoint. For more details about Faro Web SDK, read the [documentation](https://github.com/grafana/faro-web-sdk).

In the Intro to MLTP repository, Faro instruments the frontend service described in the `mythical-frontend` section of the [`docker-compose.yml`](docker-compose.yml) manifest, with source in the [`source/mythical-beasts-frontend`](source/mythical-beasts-frontend) directory.
Note that this service is optional, and is only currently available in the local Alloy-based Docker Compose manifest. The OpenTelemetry Collector does not receive Faro telemetry.

Faro is designed to continue to propagate data across frontend sessions to backend server infrastructure, and as such includes the ability to send relevant state information in headers. For traces, this is based open the OpenTelemetry Tracing Specification, and utilises the `tracestate` and `traceparent` headers to propagate data. In the case of this example, this will show traces starting in the `mythical-frontend` service.

The default setup is to send Faro data to the local Alloy instance, which will count it as a propagated trace that will include the `mythical-server` service as part of the trace.

For Grafana Cloud, using the [`docker-compose-cloud.yml`](docker-compose-cloud.yml) manifest, you can instead use Grafana Frontend to show session data, as well as statistics on user browser data such as time to first byte, etc. To do so, change the following environment variables in  the `mythical-server` configuration:
* `FARO_ENDPOINT` to the URL specified in an initialised Grafana Frontend application project, notably the `url` field in the `Settings -> Web SDK Config` section.
* `USE_GRAFANA_CLOUD` to `true`.
This will allow you to send Faro data to Grafana Cloud, and see linked traces and logs as part of Grafana Frontend.


### Beyla

Beyla is an eBPF-based tool for generating metrics and trace data without the need for application instrumentation. For more details about Beyla, read the [documentation](https://grafana.com/docs/grafana-cloud/monitor-applications/beyla/).

The Beyla services are described in the `beyla-requester`, `beyla-server` and `beyla-recorder` sections of the [`docker-compose.yml`](docker-compose.yml) manifest.

The configuration for Beyla can be found in the [`beyla/config.yaml`](beyla/config.yaml) file, and describes the main application endpoints for the Mythical Server service.

Beyla operates by using hooks into the kernel networking layer to examine calls made to it from the specified process. It then generates a set of default metrics and trace types based on the network calls made.

It also uses a subset of the OpenTelemetry environment variables/configuration options to determine where to send those metrics and traces (as well as its own envars and config options to expose extra functionality). See the configuration options for [Beyla here](https://grafana.com/docs/grafana-cloud/monitor-applications/beyla/configure/options/).

For this Docker Compose setup, a Beyla service is required for each of the other containers that should be inspected, as the pid namespace needs to be shared between the application service and the relevant Beyla service. This also allows the unique service naming for each individual application service via Beyla.

Once the Docker Compose project is running, you can see examples of traces that are emitted by Beyla can be [seen here](http://localhost:3000/explore?panes=%7B%228kW%22:%7B%22datasource%22:%22tempo%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22datasource%22:%7B%22type%22:%22tempo%22,%22uid%22:%22tempo%22%7D,%22queryType%22:%22traceqlSearch%22,%22limit%22:20,%22tableType%22:%22traces%22,%22filters%22:%5B%7B%22id%22:%22f5c8c83c%22,%22operator%22:%22%3D%22,%22scope%22:%22span%22%7D,%7B%22id%22:%22service-name%22,%22tag%22:%22service.name%22,%22operator%22:%22%3D~%22,%22scope%22:%22resource%22,%22value%22:%5B%22beyla-mythical-recorder%22,%22beyla-mythical-requester%22,%22beyla-mythical-server%22%5D,%22valueType%22:%22string%22%7D%5D,%22groupBy%22:%5B%7B%22id%22:%2285840e80%22,%22scope%22:%22span%22%7D%5D%7D%5D,%22range%22:%7B%22from%22:%22now-5m%22,%22to%22:%22now%22%7D%7D%7D&schemaVersion=1&orgId=1), and an example of the metrics that are emitted by Beyla can be [seen here](http://localhost:3000/explore?panes=%7B%228kW%22:%7B%22datasource%22:%22mimir%22,%22queries%22:%5B%7B%22refId%22:%22B%22,%22expr%22:%22histogram_quantile%280.95,%20rate%28http_server_duration_seconds_bucket%7Bhttp_route%3D~%5C%22%5C%5C%5C%5C%2F%28unicorn%7Cowlbear%7Cbeholder%7Cmanticore%7Cilithid%29%5C%22%7D%5B1m%5D%29%29%22,%22range%22:true,%22instant%22:true,%22datasource%22:%7B%22type%22:%22prometheus%22,%22uid%22:%22mimir%22%7D,%22editorMode%22:%22code%22,%22legendFormat%22:%22__auto%22,%22hide%22:false%7D%5D,%22range%22:%7B%22from%22:%22now-5m%22,%22to%22:%22now%22%7D%7D%7D&schemaVersion=1&orgId=1).


### Grafana Alloy

**Note:** We have now moved to a default of an Alloy configuration and removed the prior static config.

Grafana Alloy is a Grafana distribution of the OpenTelemetry collector, receiving metrics, logs and traces and forwarding them to relevant database stores. For more details about Grafana Alloy, read the [documentation](https://grafana.com/docs/alloy/latest/).

Grafana Alloy acts as:
* A Prometheus scraping service and metric/label rewriter.
* A Promtail (Loki logs receiver) service and processor.
* A Tempo trace receiver and span processor.
* A Pyroscope profile receiver and processor.
* Remote writer for MLT data to Grafana Cloud (or any other compatible storage system).

In this example environment, Grafana Alloy:
* Receives metrics data, via scrape configs, emitted by:
  * The microservice application.
  * The Mimir service for operational monitoring.
  * The Loki service for operational monitoring.
  * The Tempo service for operatational monitoring.
  * The Pyroscope service for profiling.
  * The Alloy itself, for operational monitoring.
  * The installed Node Exporter service.
* Receives trace data, via trace configs, emitted by the microservice application.
* Generates automatic logging lines based on the trace data received.
* Sends metric, log and trace data onwards to the Mimir, Loki and Tempo services, respectively.
* Has optional (unused by default) configurations for metrics generation and trace tail sampling.

Grafana Alloy implements a graph-based configuration via a programatic language, to define the functionality required.

Once running, you can observe the configuration running on the Grafana Alloy itself by navigating to [http://localhost:12347](http://localhost:12347). This webpage will allow you to view all of the current components being used for receiving MLT signals, as well as graphs denoting source and target relationships between components.

The full configuration for Grafana Alloy can be found [here](alloy/config.alloy).

Read the [Debugging](https://grafana.com/docs/alloy/latest/flow/monitoring/debugging/) documentation for Grafana Alloy for more details.

The [tutorial](https://grafana.com/docs/alloy/latest/get-started/configuration-syntax/) guide to working with Alloy's configuration language is a great first starting point, whilst the full [reference guide](https://grafana.com/docs/alloy/latest/reference/) for shows the currently supported components and configuration blocks.

Note that as Grafana Alloy scrapes metrics for every service defined in the [`docker-compose.yml`](docker-compose.yml) that a significant number of metric [active series](https://grafana.com/docs/grafana-cloud/billing-and-usage/active-series-and-dpm/) are produced (approximately 11,000 at time of writing).

#### Metrics Generation

It should be noted that since [v1.4.0](https://github.com/grafana/tempo/blob/main/CHANGELOG.md#v140--2022-04-28), Tempo has included the ability to generate [RED (Rate, Error, Duration)](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/) [span](https://grafana.com/docs/tempo/latest/metrics-generator/span_metrics/) and [service graph](https://grafana.com/docs/tempo/latest/metrics-generator/service_graphs/) metrics.

As such, the Grafana Alloy configuration now includes a commented section where those metrics used to be generated; this is now handled directly in Tempo via server-side metrics generation.

Whilst this is convenient for many users, you may prefer to generate metrics locally via Grafana Alloy rather than Tempo server-side. These include environments where tail-based sampling may be utilized to discard certain traces.

Tempo metrics generation will only generate span and service graph metrics for trace spans that Tempo receives. If tail sampling is active, then a full view of the metrics in a system will not be available.

In these instances, using Grafana Alloy to generate metrics can ensure a complete set of metrics for all traces span data are generated, as the Alloy carries out tail sampling post-metrics generation.

#### Flow and River Configuration

Whilst the default configuration is via Flow's River language, you can switch this to a provided Static configuration defined in YAML.

To use the Static configuration instead, follow the inline commented instructions in the `alloy` service section of the [`docker-compose.yml`](docker-compose.yml) file.

Once altered, the Static configuration can be used by restarting Docker Compose if it is currently running:
```bash
docker compose restart
```
or using the startup commands in the 'Running the Demonstration Environment' section.

## Microservice Source

The source for the microservice application can be found in the [`source`](source) directory. This three-service application utilizes a [PostgreSQL](https://www.postgresql.org/) database and an [AMQP](https://www.amqp.org/) bus to store data.

The services are written in [JavaScript](https://www.javascript.com/) and execute under [NodeJS](https://nodejs.org/en) inside [Docker](https://www.docker.com/products/docker-desktop/) containers.

The [`requester`](source/mythical-beasts-requester/index.js) service makes 'random' requests to the [`server`](source/mythical-beasts-server/index.js), which then inserts, retrieves or deletes data from the Postgres database. The `requester` service also stores data to the AMQP queue via the [`recorder`](source/mythical-beasts-recorder/index.js) service.

All three services use common code to deal with the [`queue`](source/common/queue.js), [`logging`](source/common/logging.js) and [`tracing`](source/common/tracing.js) requirements they have. The latter is an example of a simple shim API library for utilising the OpenTelemetry SDK in an application.

There is a common [`Dockerfile`](source/docker/Dockerfile) that is used to build all three services.

Pre-built images for the microservice application are published to the GitHub Container Registry (GHCR) under [`ghcr.io/grafana/intro-to-mltp`](https://github.com/grafana/intro-to-mltp/pkgs/container/intro-to-mltp):
* [`ghcr.io/grafana/intro-to-mltp:mythical-beasts-requester-latest`](https://github.com/grafana/intro-to-mltp/pkgs/container/intro-to-mltp)
* [`ghcr.io/grafana/intro-to-mltp:mythical-beasts-server-latest`](https://github.com/grafana/intro-to-mltp/pkgs/container/intro-to-mltp)
* [`ghcr.io/grafana/intro-to-mltp:mythical-beasts-recorder-latest`](https://github.com/grafana/intro-to-mltp/pkgs/container/intro-to-mltp)
* [`ghcr.io/grafana/intro-to-mltp:mythical-beasts-frontend-latest`](https://github.com/grafana/intro-to-mltp/pkgs/container/intro-to-mltp)

These are the images referenced by the Docker Compose and Kubernetes manifests in this repository. **Note:** New images are no longer published to Docker Hub; the [`docker.io/grafana/intro-to-mltp`](https://hub.docker.com/r/grafana/intro-to-mltp) images are deprecated and will not receive updates. Use the GHCR images above instead. Older tags remain available at [https://hub.docker.com/r/grafana/intro-to-mltp/tags](https://hub.docker.com/r/grafana/intro-to-mltp/tags).

An example pipeline stage in Alloy to rewrite timestamps can be enabled by uncommenting the `TIMESHIFT` environment variable for the `mythical-requester` service. See details in the [Alloy configuration file](alloy/config.alloy).

## "NoQL" Exploration

From Grafana 11, Grafana Labs introduced query-less experiences for exploring supported signals. This sandbox supports query-less metrics, logs, traces and profile investigations via the `Explore-><Signal>` menu options.

These apps allow you to use specify relevant data sources and then use the Grafana interface to drilldown into the relevant signals based on associated labels and attributes. This allows a user to quickly find anomalous signals and determine their root cause without having to craft a relevant PromQL, LogQL or TraceQL query.

**Note:** Both Explore Traces and Explore Profiles are currently in public preview and may change before finally being made generally available.

## Grafana Cloud

>**Note**: By default, as mentioned in the Grafana Alloy section, metrics, logs, traces and profiles are scraped by default from every service. If sending metrics to Grafana Cloud, check the number of signals (for example, for metrics, the number of [active series](https://grafana.com/docs/grafana-cloud/billing-and-usage/active-series-and-dpm/)) that you can store without additional cost.

In the following configuration instructions, you can generate a general purpose `write`` scope token that will work with metrics, logs and traces, but note that the profiling token is separate and needs to be generated specifically for Pyroscope.

This demo can be run against Grafana Cloud by configuring the `alloy/endpoints-cloud.json` file for each signal. This differs slightly for each of the signals.

1. Metrics - Navigate to the `Prometheus` section of your [Grafana Cloud stack](https://grafana.com/docs/grafana-cloud/account-management/cloud-portal/) and scroll to the `Sending metrics` section. Use the `url` denoted to replace the `<metricsUrl>` value in the JSON file. If you do not already have a scope token to write metrics, you can generate one under the `Password / API Token` section. *Ensure that the token is a `write` scope token.* Replace the `<metricsUsername>` and `<metricsPassword>` entries with the username and token denoted in the Cloud Stack page.
2. Logs - Navigate to the `Loki` section of your [Grafana Cloud stack](https://grafana.com/docs/grafana-cloud/account-management/cloud-portal/) and scroll to the `Sending Logs` section. Use the `url` denoted to replace the `<logsUrl>` value in the JSON file, but do not include the username and token in the url. It should look something like this: `https://logs-prod3.grafana.net/loki/api/v1/push`. If you do not already have a scope token to write metrics, you can generate one under the `Replace <Grafana.com API Token>` section. *Ensure that the token is a `write` scope token.* Replace the `<logsUsername>` and `<logsPassword>` entries with the username and token denoted in the Cloud Stack page.
3. Traces - Navigate to the `Tempo` section of your [Grafana Cloud stack](https://grafana.com/docs/grafana-cloud/account-management/cloud-portal/) and scroll to the `Sending data to Tempo` section. Use the `url` denoted to replace the `<tracesUrl>` value in the JSON file. If you do not already have a scope token to write metrics, you can generate one under the `Your <Grafana.com API Token>` section. *Ensure that the token is a `write` scope token.* Take a note of the username and token, and then run the following command in your local shell:
   ```bash
   echo '<username>:<token>' | base64
   ```
   where `<username>` is the Tempo username and `<token>` is the token you generated with the `write` scope. Copy the output from running the command and use it to replace the value of `<tracesBase64AuthToken>` in the JSON file.
4. Profiles -  Navigate to the `Pyroscope` section of your [Grafana Cloud stack](https://grafana.com/docs/grafana-cloud/account-management/cloud-portal/) and scroll to the `SDK or agent configuration` section. Use the `url` denoted to replace the `<profilesUrl>` value in the JSON file. You will need to generate a `write` scope token for Pyroscope specifically, do this by selecting the `Generate now` link in the `Password` block of the `SDK or agent configuration` section. *Ensure that the token is a `write` scope token.* Replace the `<profileUsername>` and `<profilePassword>` entries with the username and token denoted in the Cloud Stack page.
5. Run `docker compose -f docker-compose-cloud.yml up`

The Grafana Alloy will send all the signals to the Grafana Cloud stack specified in the `alloy/endpoints-cloud.json` file.

*Note:* See the [`Faro Web SDK`](#faro-web-sdk) for instructions on how to configure the right URL endpoint to send Faro data to Grafana Frontend. It is *vital* to note that you must configure your browser to disable the same-origin policies to allow the local running of a web-server that will send to Grafana Frontend (and to include `localhost` in your allowed domains). For example, in Chrome you can achieve this with the `--disable-web-security` flag.

## Using the OpenTelemetry Collector

You can also use an alternative environment that uses the OpenTelemetry Collector in place of Grafana Alloy.
Note that this only works for the local version of the repository, and *not* Grafana Cloud.

### Running the Demonstration Environment with OpenTelemetry Collector

Docker Compose downloads the required Docker images, before starting the demonstration environment.

In the following examples, the in-built `compose` command is used with a latest version of Docker (for example, `docker compose up`). If using an older version of Docker with a separate Docker Compose binary, ensure that `docker compose` is replaced with `docker-compose`.

Data is emitted from the microservice application and stored in Loki, Tempo, and Prometheus. You can login to the Grafana service to visualize this data.

*Note:* The OpenTelemetry Collector does not currently include an exporter for Pyroscope, and therefore the Docker Compose manifest for the OpenTelemetry Collector does not support the export of profiles.

To execute the environment and login:

1. Start a new command-line interface in your Operating System and run:
   ```bash
   docker compose -f docker-compose-otel.yml up
   ```
2. Login to the local Grafana service at http://localhost:3000/.

   *NOTE:* This assumes that port 3000 is not already in use. If this port is not free, edit the `docker-compose.yml` file and alter the line
   ```
   - "3000:3000"
   ```
   to some other host port that is free, for example:
   ```
   - "3123:3000"
   ```
3. Explore the data sources using the [Grafana Explorer](http://localhost:3000/explore?orgId=1&left=%7B%22datasource%22:%22Mimir%22,%22queries%22:%5B%7B%22refId%22:%22A%22%7D%5D,%22range%22:%7B%22from%22:%22now-1h%22,%22to%22:%22now%22%7D%7D).

The OpenTelemetry Collector is defined as the `opentelemetry-collector` service in the [`docker-compose-otel.yml`](docker-compose-otel.yml) manifest.

A basic configuration that mimics that of the Grafana Alloy configuration can be found in the [`otel/otel.yml`](otel/otel.yml) configuration file.

In much the same way that the Grafana Alloy configuration operates, this scrapes several targets to retrieve Prometheus metrics before batching them and remote writing them to the local Mimir service.

Additionally, the OpenTelemetry Collector receives traces via OTLP gRPC, batches them, and then remote writes them to the local Tempo instance.

## Span and service graph metrics generation
Span metrics and service metrics are also available, but have not been attached to the trace receiver defined in the Alloy configuration file as generation is handled in Tempo by default. You may switch to Alloy-based metrics generation by following the directions in the [`alloy/config.alloy`](alloy/config.alloy) file in the the `otlp_receiver` tracing configuration section. There are comments showing you which lines to uncomment to add both metrics generator collectors to add to the graph. You will also need to comment out the metrics generation in [`tempo/tempo.yaml`](tempo/tempo.yaml) to generate metrics from the Alloy rather than in Tempo (the same holds true for the OpenTelemetry metrics generation configuration sections). You can do the equivalent metrics generation in the OpenTelemetry Collector by following the relevant instructions on uncommenting/commenting `processors`, `exporters` and `receivers` sections in [`otel/otel.yaml`](otel/otel.yaml).

There are occasionally good reasons to use local span metrics and service graph generation instead of relying on the Tempo backend to do so. Cases include an oversight of your entire application metrics, which could potentially be obscured should you enable tail sampling (as the Tempo metrics generator will only generate metrics for trace spans that it ingests). Because tail sampling can be configured in the pipeline at a later stage to that of metrics generation, this ensures that all traces spans can be used to generate a complete metrics view regardless if those traces are discarded later in the pipeline.

>**Note:**
* The naming scheme in Grafana Alloy and OpenTelemetry collector is different to that of Tempo. The newer [spanmetrics connector](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/connector/spanmetricsconnector/README.md#span-to-metrics-processor-to-span-to-metrics-connector) details the changes, but in the provided dashboards, any reference to the metrics prefix `traces_spanmetrics_latency_` should be altered to `traces_spanmetrics_duration_milliseconds_`, should you choose to use Grafana Alloy/OpenTelemetry generated metrics.
* Metrics generation adds a significant load to the Grafana Alloy/OpenTelemetry Collector. You may find that on machines with smaller resources that removing the k6 service (by commenting it out in the relevant Docker Compose manifests, or removing it entirely) will prevent unexpected resource use and/or container failures due to limited CPU and memory resources.

## Smoke tests

The smoke test builds all four application images from your checkout and starts an isolated copy of the local Alloy stack. It uses the backend images and configuration from `docker-compose.yml`.

You need Docker, Docker Compose 2.24.0 or newer, and Node.js 22 or newer on your host. Run this command from the repository root:

```bash
node tests/smoke/run.mjs
```

The test makes sure that:

- The frontend serves HTML and JavaScript bundles, and its API proxy supports creation, retrieval, and deletion.
- The API persists a unique unicorn name and removes it after deletion. All five beast endpoints return non-empty lists that contain test names, both directly and through the frontend proxy.
- The requester sends messages through RabbitMQ, and the recorder consumes them.
- Mimir returns application metrics and span metrics generated by Tempo.
- Loki and Tempo return the log and trace from a request with a unique trace ID.
- Tempo returns requester and recorder traces, and Pyroscope returns CPU profile samples from all three backend services.
- Grafana provisions the four telemetry data sources and the MLT dashboard. Each data source returns telemetry through the Grafana proxy. The HTTP status panel returns data when Grafana executes its provisioned query.

The test sets `ALWAYS_SUCCEED=true` to disable the demo's deliberate random POST failures. Other application and telemetry settings come from the local stack.

Each run uses a unique Compose project, application image tags, network, and database volume. It publishes no host ports. It does not use or stop your normal demo stack. The runner removes its containers, network, volumes, and four application image tags after success, failure, or interruption. It also removes images from partial builds. Docker retains shared backend images and the build cache.

Startup, seeded beast list checks, and telemetry ingestion each have a 180-second retry window. Failed assertions produce a nonzero exit code. Container logs, container status, and the resolved Compose configuration are saved under `tests/artifacts/<project>/`. Set `SMOKE_ARTIFACT_DIR` to change that location.

The [smoke test workflow](.github/workflows/smoke-test.yaml) runs on every pull request. It also runs on pushes to `main` that change application source, Compose manifests, local telemetry configuration, or tests. It uploads stack diagnostics even when the test fails. You can also run it manually through GitHub Actions. To block merges when the test fails, make the `smoke` job a required check in the repository's branch rules.

To test the smoke assertions and runners without Docker or a Kubernetes cluster:

```bash
node --test tests/smoke/*.test.mjs tests/kubernetes/*.test.mjs
```

To test the local OpenTelemetry Collector variant and the k6 script, run:

```bash
node tests/smoke/run.mjs --otel
```

This uses `docker-compose-otel.yml` and builds the three backend images. It checks that Tempo receives the trace from a known API request and that Mimir receives requester metrics scraped by the Collector. It then runs `k6/mythical-loadtest.js` on the same isolated stack with one virtual user and two iterations. The k6 run fails on HTTP errors or failed status checks. The test also queries Mimir for a k6 metric tagged with that run's project name.

The workflow runs this variant in the separate `Collector and k6 smoke test` job. Its diagnostics include the k6 output. Neither Compose test uses Grafana Cloud credentials or applies latency thresholds. The tests do not cover the Cloud variant, browser interactions or Faro telemetry, or Beyla.

## Kubernetes smoke test

The Kubernetes test deploys the application manifests from [`k8s/mythical`](k8s/mythical) into a disposable [kind](https://kind.sigs.k8s.io/docs/user/quick-start/) cluster. It builds the four application images from your checkout and loads them into that cluster. The kind node pulls the other images directly from their registries. The test does not publish images or use your active `kubectl` context.

You need Docker Engine 28.0 or newer, Docker Compose 2.24.0 or newer, Node.js 22 or newer, kind 0.33.0, and kubectl for Kubernetes 1.37. The test pins a Kubernetes 1.37.0 node image by digest. It uses `docker image save --platform` to export the locally built images for the kind node's platform. Run this command from the repository root:

```bash
node tests/kubernetes/run.mjs
```

The test retains the server deployment's three replicas and the database PVC from the repository manifests. Test-only overrides replace application image references with local build tags and set `imagePullPolicy: Never`. They replace the tracing endpoint placeholder and supply local log and profile endpoints. The test also sets `ALWAYS_SUCCEED=true`, as the Compose test does.

The test adds a frontend and local Alloy, Grafana, Mimir, Loki, Tempo, and Pyroscope deployments. Their images and configuration come from the Compose manifests and repository files, rather than a separate set of version pins. Kubernetes ConfigMaps supply the configuration and the shared smoke assertions. A test-only Alloy adapter discovers application pods in the `default` namespace and scrapes each pod separately. A namespace-scoped role permits Alloy to read those pods. Scraping the server's ClusterIP instead can miss metrics from some of its three replicas.

The test makes sure that:

- The application deployments become available and Kubernetes Services route traffic to them.
- Alloy scrapes every server replica with a distinct metrics instance label.
- The [shared smoke assertions](#smoke-tests) pass inside the cluster, including API and proxy CRUD, queue consumption, and all four telemetry signals.
- Grafana returns telemetry through its data source proxies and executes the provisioned MLT dashboard query.
- A stored unicorn name survives replacement of the PostgreSQL pod on the same PVC and bound volume.
- The API can read and delete that name after the database restart.

The database restart currently causes API pods to restart after their database connections close. Kubernetes restarts them, and the persistence check waits for the API to recover. This check does not prove uninterrupted API availability during a database restart.

Each run uses a unique cluster name, application image tags, and a dedicated kubeconfig under `tests/artifacts/<cluster>/`. Every cluster API command specifies that kubeconfig and context. kind publishes its API on a local port. The demo services do not publish host ports.

The runner saves resource state, events, pod logs, check results, and kind diagnostics before cleanup. It deletes its cluster and its four application image tags after success, failure, or interruption. It does not delete other clusters or shared image tags. Set `SMOKE_ARTIFACT_DIR` to change the diagnostics directory.

The [smoke test workflow](.github/workflows/smoke-test.yaml) includes a separate `Kubernetes smoke test` job on every pull request. It also runs for relevant pushes to `main`, including Kubernetes manifest changes. The job uploads diagnostics after success or failure, excluding the generated kubeconfig. To require this test before merging, add `Kubernetes smoke test` to the required checks in the repository's branch rules.

This test uses a fresh PostgreSQL 18 PVC. It does not test migration of PostgreSQL 14 data or deployment to a managed cluster. It does not cover Grafana Cloud, cluster-specific storage drivers, network policies, ingress, browser interactions, Beyla, or k6.
