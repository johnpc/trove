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

  Scenario: Reply all answers the sender and keeps everyone else on the thread in Cc
    Given I am signed in
    When I open the message titled "Q1 roadmap review — can you take the first 20 minutes?"
    Then the message was sent to "me" and copied to "Dana Kim, Sam Okafor"
    When I start a reply to all
    Then the draft is addressed to "priya@acme-widgets.demo" with the subject "Re: Q1 roadmap review — can you take the first 20 minutes?"
    And the draft copies "Dana Kim <dana.kim@acme-widgets.demo>, Sam Okafor <sam.okafor@gmail.demo>"
    When I write "Thursday 10 works." and send
    Then a toast says "Sent"

  Scenario: Forwarding carries the message but asks who it goes to
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    And I start a forward
    Then the draft is addressed to "" with the subject "Fwd: Thanksgiving photos"
    And the draft quotes "Finally got the pictures"
    When I address it to "sam@example.com" with the subject "Fwd: Thanksgiving photos"
    And I write "Thought you'd like this." and send
    Then a toast says "Sent"

  Scenario: An archived message can still be answered
    Given I am signed in
    When I archive the message from "Jira" by swiping it left
    And I open the Archive view
    And I open the message titled "[ACME-2291] Sync worker retries exhausted — reopened"
    And I start a reply
    Then the draft is addressed to "jira@acme-widgets.demo" with the subject "Re: [ACME-2291] Sync worker retries exhausted — reopened"
    When I go back
    And I go back to the Archive
    And I restore the message from "Jira"
    And I go back to the inbox
    Then a message titled "[ACME-2291] Sync worker retries exhausted — reopened" is listed

  Scenario: Cancelling a draft with something typed asks first
    Given I am signed in
    When I start a new message
    And I cancel the draft
    Then I am on the inbox
    When I start a new message
    And I address it to "sam@example.com" with the subject "Climbing"
    And I cancel the draft
    Then I am asked whether to keep the draft
    When I keep writing
    Then the draft is addressed to "sam@example.com" with the subject "Climbing"
    When I cancel the draft
    And I delete the draft
    Then I am on the inbox

  Scenario: A new message needs a recipient before it can go
    Given I am signed in
    When I start a new message
    Then the draft cannot be sent yet because "Add at least one recipient."
    When I address it to "sam@example.com" with the subject "Climbing"
    And I write "Saturday still on?" and send
    Then a toast says "Sent"

  Scenario: A draft put down with Save Draft waits in Drafts and reopens as it was
    Given I am signed in
    When I start a new message
    And I address it to "sam@example.com" with the subject "Climbing plans"
    And I cancel the draft
    And I save the draft
    Then I am on the inbox
    When I open Drafts
    Then Drafts lists 1 draft, "Climbing plans" to "sam@example.com"
    When I open that draft
    Then the draft is addressed to "sam@example.com" with the subject "Climbing plans"
    When I cancel the draft
    And I delete the draft
    And I open Drafts
    Then Drafts is empty

  Scenario: A file can be attached to a draft and taken back off
    Given I am signed in
    When I start a new message
    And I address it to "sam@example.com" with the subject "Photos"
    And I attach the file "notes.txt"
    Then the draft lists the attachment "notes.txt"
    When I remove the attachment "notes.txt"
    Then the draft lists no attachments

