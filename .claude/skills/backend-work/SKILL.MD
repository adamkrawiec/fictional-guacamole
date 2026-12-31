---

name: backend-work
description: ruleset when working with backend
---

boundaries:
1. when you work on backend task, make no changes to frontend.


conventions:
this is a REST API. Define routes handlers as functions in a file, let's call them controllers, then use those as handlers for routes. Define routes in route files.

when analyse the code you see a repetion pattern accross multiple handlers, check if this could be a middleware (f.ex. setting up a todo by id no paths including /:id, authorizing the resource).

When the work requires filters, that would become where() statement, in the controller, make a Query object, and store all filtering logic outside of controllers. I want controllers to be skinny: complex queries, logic, validation - should be defined elsewhere. Also this should have own layer of specs.

When you add a mailer, add a class that implements interface QueuedMailer. Email body write as html and txt file in emails/templates