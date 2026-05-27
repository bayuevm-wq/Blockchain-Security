import os
import json
import asyncio
import logging
from typing import Callable, Awaitable, Dict, Any

# Configure logger
logger = logging.getLogger("shared.queue")
logging.basicConfig(level=logging.INFO)

KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")

# Try importing confluent-kafka or aiokafka
# If not installed, we fallback to a mock in-memory event bus for robust local runtime
try:
    from aiokafka import AIOKafkaProducer, AIOKafkaConsumer
    AIOKAFKA_AVAILABLE = True
except ImportError:
    AIOKAFKA_AVAILABLE = False
    logger.warning("aiokafka package not found. Falling back to in-memory event loop message bus.")

class KafkaEventBus:
    def __init__(self):
        self.producer = None
        self._in_memory_handlers: Dict[str, list] = {}

    async def start(self):
        if AIOKAFKA_AVAILABLE:
            try:
                self.producer = AIOKafkaProducer(
                    bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                    value_serializer=lambda v: json.dumps(v).encode("utf-8")
                )
                await self.producer.start()
                logger.info(f"Connected to Kafka broker at {KAFKA_BOOTSTRAP_SERVERS}")
                return
            except Exception as e:
                logger.error(f"Failed to connect to Kafka: {e}. Defaulting to in-memory queue.")
                self.producer = None

    async def publish(self, topic: str, key: str, message: dict):
        """Publishes an event to the designated Kafka topic."""
        if self.producer:
            try:
                await self.producer.send_and_wait(topic, key=key.encode("utf-8"), value=message)
                logger.info(f"Published message to Kafka topic '{topic}': {key}")
                return
            except Exception as e:
                logger.error(f"Kafka send failed: {e}. Falling back to in-memory dispatch.")
        
        # In-Memory Dispatch
        logger.info(f"[In-Memory Event Bus] Dispatching on topic '{topic}': {key}")
        if topic in self._in_memory_handlers:
            for handler in self._in_memory_handlers[topic]:
                # Non-blocking fire and forget task
                asyncio.create_task(handler(message))

    async def subscribe(self, topic: str, group_id: str, handler: Callable[[dict], Awaitable[None]]):
        """Subscribes to a topic. Non-blocking consumer loop."""
        if AIOKAFKA_AVAILABLE and self.producer is not None:
            async def run_consumer():
                consumer = AIOKafkaConsumer(
                    topic,
                    bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                    group_id=group_id,
                    value_deserializer=lambda m: json.loads(m.decode("utf-8"))
                )
                await consumer.start()
                try:
                    async for msg in consumer:
                        try:
                            await handler(msg.value)
                        except Exception as e:
                            logger.error(f"Error executing message handler: {e}")
                finally:
                    await consumer.stop()
            
            asyncio.create_task(run_consumer())
            logger.info(f"Registered Kafka consumer on topic '{topic}', group '{group_id}'")
        else:
            # Register in-memory handler
            if topic not in self._in_memory_handlers:
                self._in_memory_handlers[topic] = []
            self._in_memory_handlers[topic].append(handler)
            logger.info(f"Registered in-memory subscriber for topic '{topic}'")

    async def stop(self):
        if self.producer:
            await self.producer.stop()

# Singleton event bus instance
event_bus = KafkaEventBus()
