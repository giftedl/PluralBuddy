package app.pluralbuddy.types

import io.ktor.http.HttpStatusCode
import io.ktor.server.application.ApplicationCall
import io.ktor.server.response.respond
import io.ktor.server.routing.RoutingCall
import kotlinx.serialization.Contextual
import kotlinx.serialization.Serializable

@Serializable
abstract class IncludedStatusError(val error: HTTPError, @Contextual val status: HttpStatusCode)

suspend fun ApplicationCall.respondError(error: IncludedStatusError) {
    this.respond(error.status, HTTPErrorResponse(listOf(error.error)))
}