Feature: Search reaches the mail server
  Trove holds the recent inbox; the mail server holds the years. A search asks
  both: what Trove has answers at once, and what the server finds — by body
  too, in the Archive, Sent and the folders — joins the list a moment later,
  each row from elsewhere saying where it lives.

  Scenario: Mail Trove never pulled is found at the server and opens like any other
    Given I am signed in
    When I search for "grandma"
    Then a message titled "Grandma's pie recipe" is listed
    And the row titled "Grandma's pie recipe" is tagged "Archive"
    When I open the message titled "Grandma's pie recipe"
    Then the message detail shows "Two sticks of butter" in the body

  Scenario: Words only a message's body holds are found
    Given I am signed in
    When I search for "slides optional"
    Then a message from "Priya Natarajan" titled "Q1 roadmap review — can you take the first 20 minutes?" is listed
    And the inbox lists 1 messages

  Scenario: A filed hit says which folder it is in
    Given I am signed in
    When I search for "eticket"
    Then a message titled "Your eTicket receipt — DTW to SEA" is listed
    And the row titled "Your eTicket receipt — DTW to SEA" is tagged "Travel"

  Scenario: One mailbox's search asks that mailbox alone
    Given I am signed in
    When I pick the "Work" mailbox chip
    And I search for "grandma"
    Then the inbox shows "Nothing matches"
    When I pick the "Personal" mailbox chip
    And I search for "grandma"
    Then a message titled "Grandma's pie recipe" is listed

  Scenario: When the mail server does not answer, the list says so and still points at the Archive
    Given I am signed in
    And the mail server's search is down
    When I archive the message from "Jira" by swiping it left
    And I search for "ACME-2291"
    Then the inbox shows "Nothing matches"
    And the search says "Your mail server didn’t answer"
    And the list offers "1 match in the Archive"
    When I follow the matches to the Archive
    Then a message from "Jira" titled "[ACME-2291] Sync worker retries exhausted — reopened" is listed
    When I restore the message from "Jira"
    And I go back to the inbox
