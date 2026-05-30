from config.settings import Settings


def test_settings_parse_domain_csv():
    settings = Settings(allowed_domains="*.google.com, linkedin.com", blocked_domains="bad.example")
    assert settings.allowed_domains == ["*.google.com", "linkedin.com"]
    assert settings.blocked_domains == ["bad.example"]

