from browser.security import DomainPolicy, requires_human_confirmation


def test_domain_policy_blocks_prohibited_domain():
    policy = DomainPolicy(allowed_domains=[], blocked_domains=["*.example.com"])
    assert not policy.is_allowed("https://pay.example.com/checkout")
    assert policy.is_allowed("https://openai.com")


def test_domain_policy_honors_allow_list():
    policy = DomainPolicy(allowed_domains=["*.google.com"], blocked_domains=[])
    assert policy.is_allowed("https://mail.google.com")
    assert not policy.is_allowed("https://example.com")


def test_dangerous_instruction_requires_confirmation():
    assert requires_human_confirmation("Book ticket and pay online")
    assert not requires_human_confirmation("Read latest AI news")

