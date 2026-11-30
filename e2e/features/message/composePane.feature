@desktop
Feature: Writing beside the list on a wide screen
  As a reader at a desk
  I want to answer a message without leaving the list
  So that Trove feels like the mail client I already know

  Scenario: Reply opens in the reading pane and Cancel gives the pane back
    Given I am signed in
    When I open the message "Thanksgiving photos" beside the list
    And I start a reply
    Then the draft sits beside the list, addressed to "mom@family.demo"
    And the row "Thanksgiving photos" stays selected
    When I cancel the draft
    Then the pane shows nothing selected and the list is still there

  Scenario: Send from the pane toasts and empties the pane
    Given I am signed in
    When I open the message "Thanksgiving photos" beside the list
    And I start a reply
    And I write "Love the one with the dog!" and send
    Then a toast says "Sent"
    And the pane shows nothing selected and the list is still there

  Scenario: A row tapped mid-draft waits until the draft is done
    Given I am signed in
    When I open the message "Thanksgiving photos" beside the list
    And I start a reply
    And I write "Half a thought" into the draft
    And I click the row "Re: climbing Saturday?"
    Then the draft is still open
    When I cancel the draft
    And I discard the message
    Then the pane reads "Re: climbing Saturday?"
