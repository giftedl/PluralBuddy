package app.pluralbuddy.services

import app.pluralbuddy.types.HTTPError
import app.pluralbuddy.types.errors.InternalServerError
import app.pluralbuddy.types.errors.SystemNotFoundError
import app.pluralbuddy.types.errors.SystemNotFoundResponseError
import app.pluralbuddy.types.errors.UnauthorizedError
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import kotlinx.serialization.ContextualSerializer
import kotlinx.serialization.KSerializer
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.Json
import kotlinx.serialization.modules.SerializersModule
import kotlinx.serialization.modules.contextual
import kotlinx.serialization.modules.polymorphic
import kotlinx.serialization.modules.subclass
import kotlinx.serialization.serializer

object HTTPStatusCodeSerializer : KSerializer<HttpStatusCode> {
    override val descriptor: SerialDescriptor = PrimitiveSerialDescriptor(
        "pluralbuddy.StatusCode", PrimitiveKind.INT)

    override fun serialize(encoder: Encoder, value: HttpStatusCode) {
        encoder.encodeInt(value = value.value)
    }

    override fun deserialize(decoder: Decoder): HttpStatusCode {
        val integer = decoder.decodeInt()

        return HttpStatusCode.fromValue(integer)
    }
}

fun Application.configureSerialization() {
    install(ContentNegotiation) {
        json(Json {
            classDiscriminator = "_type"
            serializersModule = SerializersModule {
                contextual(HTTPStatusCodeSerializer)
                polymorphic(HTTPError::class) {
                    subclass(UnauthorizedError::class)
                    subclass(InternalServerError::class)
                    subclass(SystemNotFoundResponseError::class)
                }
            }
        })
    }
}