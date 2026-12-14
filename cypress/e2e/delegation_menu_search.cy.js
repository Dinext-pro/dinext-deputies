/**
 * ISS-2026-03275: Login-as menu sorted by FIO and filterable by search.
 * Static fixture — no ERP credentials (CI.md read-only acceptance).
 */
describe("delegation Login-as menu", () => {
	beforeEach(() => {
		cy.visit("/cypress/fixtures/delegation_menu.html");
	});

	it("lists users in FIO (last/first/middle) order", () => {
		cy.get(".delegation-menu a.dropdown-item")
			.then(($items) => [...$items].map((el) => el.textContent.trim()))
			.should("deep.equal", [
				"Ivanov Ivan Ivanovich",
				"Petrov Petr",
				"Sidorov Sidr",
			]);
	});

	it("filters menu items by search query", () => {
		cy.get(".delegation-search input").type("petrov");
		cy.get(".delegation-menu a.dropdown-item:visible").should("have.length", 1);
		cy.get(".delegation-menu a.dropdown-item:visible").should(
			"have.text",
			"Petrov Petr"
		);
	});

	it("search input spans full menu width", () => {
		cy.get(".delegation-search").then(($search) => {
			const menuWidth = $search.parent()[0].getBoundingClientRect().width;
			const searchWidth = $search[0].getBoundingClientRect().width;
			expect(searchWidth).to.be.closeTo(menuWidth, 2);
		});
		cy.get(".delegation-search input").then(($input) => {
			const box = $input[0].getBoundingClientRect();
			const parent = $input.parent()[0].getBoundingClientRect();
			expect(box.width).to.be.at.least(parent.width - 24);
		});
	});
});
