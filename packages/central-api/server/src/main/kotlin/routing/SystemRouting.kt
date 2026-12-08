package app.pluralbuddy.routing

import app.pluralbuddy.services.configureAuthenticationSecurity
import app.pluralbuddy.types.PluralBuddySystem
import app.pluralbuddy.types.body.EditSystemBody
import app.pluralbuddy.types.errors.SystemNotFoundError
import app.pluralbuddy.types.respondError
import app.pluralbuddy.types.response.GetSystemResponse
import app.pluralbuddy.util.refreshRerunBoundary
import app.pluralbuddy.util.requireOkay
import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.engine.cio.*
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.http.headers
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.request.receive
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.utils.io.*

@OptIn(ExperimentalKtorApi::class)
suspend fun Application.systemRouting() {
    val pluralbuddy = configureAuthenticationSecurity()

    routing {
        authenticateWith(pluralbuddy.session) {
            val client = HttpClient(CIO) {
                install(ContentNegotiation) {
                    json()
                }
            }
            get("/api/v1/system/{systemId}") {
                val userSystemResponse = refreshRerunBoundary(pluralbuddy) { user ->
                    client.get("https://pluralbuddy.app/api/v1/users/${call.parameters["systemId"]}/system") {
                        headers {
                            bearerAuth(user)
                        }
                    }.requireOkay()
                }

                val body = userSystemResponse!!.body<GetSystemResponse>()
                val system = body.data ?:
                    return@get call.respondError(SystemNotFoundError());

                call.respond(system)
            }

            post("/api/v1/system") {
                val body = call.receive<EditSystemBody>()
                val userSystemResponse = refreshRerunBoundary(pluralbuddy) { user ->
                    val request = client.post("https://pluralbuddy.app/api/v1/users/@me/system/edit") {
                        contentType(ContentType.Application.Json)
                        headers {
                            bearerAuth(user)
                        }
                        setBody(body)
                    }

                    println(request)

                    request;
                }

                println(userSystemResponse)

                val resBody = userSystemResponse!!.body<GetSystemResponse>()
                val system = resBody.data ?:
                    return@post call.respondError(SystemNotFoundError());

                call.respond(system)
            }
        }
    }
}