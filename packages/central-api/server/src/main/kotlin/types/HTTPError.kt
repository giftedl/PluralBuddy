package app.pluralbuddy.types

import kotlinx.serialization.Serializable

@Serializable
open class HTTPError(val description: String)