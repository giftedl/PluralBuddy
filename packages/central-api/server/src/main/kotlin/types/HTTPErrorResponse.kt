package app.pluralbuddy.types

import kotlinx.serialization.Serializable

@Serializable
 class HTTPErrorResponse(val errors: List<HTTPError>)