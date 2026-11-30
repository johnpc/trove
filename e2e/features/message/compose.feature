Feature: Writing mail
  As a reader
  I want to answer or forward a message, or start a new one, from the mailbox it belongs to
  So that Trove is the only mail app I need open

  Scenario: Replying quotes the message and sends from its mailbox
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    And I start a reply
    Then the draft is addressed to "mom@family.demo" with the subject "Re: Thanksgiving photos"
    And the draft quotes "Finally got the pictures"
    When I write "Love the one with the dog!" and send
    Then a toast says "Sent"
    And the message detail shows "fridge" in the body

  Scenario: A new message needs a recipient before it can go
    Given I am signed in
    When I start a new message
    Then the draft cannot be sent yet because "Add at least one recipient."
    When I address it to "sam@example.com" with the subject "Climbing"
    And I write "Saturday still on?" and send
    Then a toast says "Sent"
