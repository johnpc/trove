Feature: Reading a message
  As a reader
  I want to open a message and decide once: keep it or archive it
  So that triage never takes more than a tap

  Scenario: Opening a message shows its body
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    Then the message detail shows "fridge" in the body

  Scenario: The files that came with a message are listed and open in their own tab
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    Then the message lists the attachments "IMG_4471.jpg, IMG_4472.jpg, IMG_4480.jpg"
    And the message row shows a paperclip
    When I open the attachment "IMG_4472.jpg"
    Then a tab opens showing "IMG_4472.jpg"

  Scenario: A message shows the rest of its conversation, and one tap opens the reply
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    Then the conversation lists 1 more message, from "John"
    When I open that message from the conversation
    Then the message detail shows "Framing the one with the dog" in the body

  Scenario: Marking a message unread hands it back as new
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    And I mark it unread
    And I go back
    Then the message from "Mom" is unread
    When I open the message titled "Thanksgiving photos"
    And I go back
    Then the message from "Mom" is read

  Scenario: A message written in HTML reads as the sender wrote it, images and all
    Given I am signed in
    When I open the message titled "Last chance: 40% off everything ends tonight"
    Then the message detail shows "Free shipping over $50" in the body
    And the body loads the sender's image

  Scenario: A message can be filed in a folder and brought back to the inbox
    Given I am signed in
    When I open the message titled "Your November statement is ready"
    And I move it to the folder "Receipts"
    Then a toast says "Moved 1 message to Receipts"
    And no message titled "Your November statement is ready" is listed
    When I open the You tab
    And I open the mailbox "Personal"
    And I open the folder "Receipts"
    Then a message titled "Your November statement is ready" is listed
    When I send the message from "City Power & Light" back to the inbox
    Then a toast says "Moved 1 message to Inbox"
    And no message from "City Power & Light" is listed
    When I open the inbox from the tab bar
    Then a message titled "Your November statement is ready" is listed

  Scenario: What I sent is a folder of its mailbox, addressed to who received it
    Given I am signed in
    When I open the You tab
    And I open the mailbox "Personal"
    And I open the folder "Sent"
    Then the first row is addressed "To Mom"

  Scenario: A mailing list's message offers the way out
    Given I am signed in
    When I open the message titled "Saturday: markets, a rocket, and the week in five charts"
    Then the message offers to unsubscribe
    When I unsubscribe
    Then a toast says "Unsubscribed from The Daily Brief."
    And the message says I left the list

  Scenario: Archiving from the detail screen returns to the inbox with Undo
    Given I am signed in
    When I open the message titled "Your November statement is ready"
    And I archive it from the detail screen
    Then an undo toast says "Archived 1 message"
    And no message titled "Your November statement is ready" is listed
    When I undo
    Then a message titled "Your November statement is ready" is listed
    And after a reload a message titled "Your November statement is ready" is listed

  Scenario: The details show the address a message was sent to, ready to copy
    Given I am signed in
    When I open the message titled "Q1 roadmap review — can you take the first 20 minutes?"
    And I open the message details
    Then the details list the address "john@acme-widgets.demo"
    When I copy the address "john@acme-widgets.demo"
    Then a toast says "Copied john@acme-widgets.demo"
    And the clipboard holds "john@acme-widgets.demo"

  @desktop
  Scenario: The reading pane's details show the address a message was sent to, ready to copy
    Given I am signed in
    When I open the message "Q1 roadmap review — can you take the first 20 minutes?" beside the list
    And I open the message details
    Then the details list the address "john@acme-widgets.demo"
    When I copy the address "john@acme-widgets.demo"
    Then a toast says "Copied john@acme-widgets.demo"
    And the clipboard holds "john@acme-widgets.demo"

  Scenario: A message too large to keep arrives in full when it is opened
    Given I am signed in
    When I open the message titled "Saturday: markets, a rocket, and the week in five charts"
    Then the message shows the sender's HTML containing "five charts"
