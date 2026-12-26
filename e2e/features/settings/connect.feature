Feature: Letting an outside app use Trove (MCP connector)
  An MCP client such as Claude sends a person to Trove's own connect page. They
  sign in the way they always do, see what is being asked, and approve once;
  the client gets its code and the person is sent straight back.

  Scenario: Approving sends me back to the app with a code
    Given I am signed in
    When an app asks to connect to my Trove
    Then the connect page asks me to let "an app on this computer" use my mail
    When I approve the connection
    Then I am sent back to the app with a code

  Scenario: A request with nowhere safe to send the code is refused
    Given I am signed in
    When an app asks to connect with a redirect to "https://evil.example/cb"
    Then the connect page says "Trove does not send codes to https://evil.example/cb."

  Scenario: Not now shares nothing
    Given I am signed in
    When an app asks to connect to my Trove
    And I decline the connection
    Then the connect page says "Nothing was shared"
