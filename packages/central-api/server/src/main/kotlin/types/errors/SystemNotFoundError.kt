package app.pluralbuddy.types.errors

import app.pluralbuddy.types.HTTPError
import app.pluralbuddy.types.IncludedStatusError
import io.ktor.http.HttpStatusCode
import kotlinx.serialization.Serializable

@Serializable
class SystemNotFoundError : IncludedStatusError(
    error = SystemNotFoundResponseError(),
    status = HttpStatusCode.NotFound
)

@Serializable
class SystemNotFoundResponseError : HTTPError(description = "System Not Found 4001")