package app.pluralbuddy.types.body

import kotlinx.serialization.Serializable

@Serializable
data class EditSystemBody(
    val systemName: String? = null,
    val systemDisplayTag: String? = null,
    val displayTagMap: Map<String, String>? = null,
    val systemDescription: String? = null,
    val systemAvatar: String? = null,
    val systemBanner: String? = null,
    val systemPronouns: String? = null,
    val nicknameFormat: String? = null,
    val latchExpiration: Int? = null,
    val public: Int? = null,
    val flags: Int? = null,
    val disabledGuilds: Array<String>? = null,
    val disabled: Boolean? = null,
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (javaClass != other?.javaClass) return false

        other as EditSystemBody

        if (latchExpiration != other.latchExpiration) return false
        if (public != other.public) return false
        if (flags != other.flags) return false
        if (disabled != other.disabled) return false
        if (systemName != other.systemName) return false
        if (systemDisplayTag != other.systemDisplayTag) return false
        if (displayTagMap != other.displayTagMap) return false
        if (systemDescription != other.systemDescription) return false
        if (systemAvatar != other.systemAvatar) return false
        if (systemBanner != other.systemBanner) return false
        if (systemPronouns != other.systemPronouns) return false
        if (nicknameFormat != other.nicknameFormat) return false
        if (!disabledGuilds.contentEquals(other.disabledGuilds)) return false

        return true
    }

    override fun hashCode(): Int {
        var result = latchExpiration.hashCode()
        result = 31 * result + public.hashCode()
        result = 31 * result + flags.hashCode()
        result = 31 * result + disabled.hashCode()
        result = 31 * result + systemName.hashCode()
        result = 31 * result + systemDisplayTag.hashCode()
        result = 31 * result + displayTagMap.hashCode()
        result = 31 * result + systemDescription.hashCode()
        result = 31 * result + systemAvatar.hashCode()
        result = 31 * result + systemBanner.hashCode()
        result = 31 * result + systemPronouns.hashCode()
        result = 31 * result + nicknameFormat.hashCode()
        result = 31 * result + (disabledGuilds?.contentHashCode() ?: 0)
        return result
    }
}