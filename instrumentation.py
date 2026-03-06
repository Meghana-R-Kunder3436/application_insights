from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.exporter.prometheus import PrometheusMetricReader

metric_reader = PrometheusMetricReader()
provider = MeterProvider(metric_readers=[metric_reader])
metrics.set_meter_provider(provider)

meter = metrics.get_meter(__name__)

# Custom metrics example
request_counter = meter.create_counter(
    "custom_request_counter",
    description="Counts custom events"
)