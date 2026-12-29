// This is shared between the requester, the recorder and the server
// As such, to only do what's needed, we init using a
// function and then pass the service context to
// determine what to initialise.
module.exports = (context, serviceName) => {
  // Include all OpenTelemetry dependencies for tracing
  const api = require("@opentelemetry/api");
  const { AsyncLocalStorageContextManager } = require('@opentelemetry/context-async-hooks');
  const { CompositePropagator, W3CBaggagePropagator, W3CTraceContextPropagator } = require('@opentelemetry/core');
  const { SimpleSpanProcessor, TracerProvider } = require('@opentelemetry/sdk-trace');
  const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
  const { resourceFromAttributes } = require('@opentelemetry/resources');
  const { ATTR_SERVICE_NAME } = require('@opentelemetry/semantic-conventions');
  const { registerInstrumentations } = require('@opentelemetry/instrumentation');
  const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

  return async () => {
    const resource = resourceFromAttributes({
      [ATTR_SERVICE_NAME]: serviceName,
    });

    // Export via OTLP gRPC
    const exporter = new OTLPTraceExporter({
      url: `${process.env.TRACING_COLLECTOR_HOST}:${process.env.TRACING_COLLECTOR_PORT}`
    });

    const provider = new TracerProvider({
      resource,
      spanProcessors: [new SimpleSpanProcessor({ exporter })],
    });
    const traceContext = new W3CTraceContextPropagator();
    api.context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
    api.propagation.setGlobalPropagator(new CompositePropagator({
      propagators: [traceContext, new W3CBaggagePropagator()],
    }));
    api.trace.setGlobalTracerProvider(provider);

    // Create a new header for propagation from a given span
    let createPropagationHeader;
    if (context === 'requester') {
      createPropagationHeader = (span) => {
        const carrier = {};
        // Inject the current trace context into the carrier object
        traceContext.inject(
            api.trace.setSpanContext(api.ROOT_CONTEXT, span.spanContext()),
            carrier,
            api.defaultTextMapSetter
        );
        return carrier;
      };
    }

    registerInstrumentations({
      instrumentations: [getNodeAutoInstrumentations()],
    });

    // Return instances of the API and the tracer to the calling app
    return {
      tracer: api.trace.getTracer(serviceName),
      api: api,
      propagator: createPropagationHeader,
    }
  };
};
