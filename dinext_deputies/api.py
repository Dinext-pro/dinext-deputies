import frappe
from frappe.utils import today


def _format_display_name(first_name, middle_name, last_name):
	"""Фамилия Имя Отчество (отчество — при наличии)."""
	parts = [last_name, first_name, middle_name]
	return " ".join(p.strip() for p in parts if p and p.strip())


@frappe.whitelist()
def get_delegatable_users():
	user = frappe.session.user
	user_roles = frappe.get_roles()

	fields = ["name", "first_name", "middle_name", "last_name"]

	if "System Manager" in user_roles or user == "Administrator":
		rows = frappe.get_all(
			"User",
			filters={"enabled": 1},
			fields=fields,
		)
	else:
		today_date = today()
		User = frappe.qb.DocType("User")
		UserDelegate = frappe.qb.DocType("User Delegate")

		rows = (
			frappe.qb.from_(User)
			.inner_join(UserDelegate)
			.on(UserDelegate.delegator == User.name)
			.select(
				User.name,
				User.first_name,
				User.middle_name,
				User.last_name,
			)
			.where(UserDelegate.delegate == user)
			.where(UserDelegate.from_date <= today_date)
			.where(UserDelegate.to_date >= today_date)
			.where(User.enabled == 1)
			.run(as_dict=True)
		)

	for r in rows:
		r["display_name"] = _format_display_name(
			r.get("first_name"), r.get("middle_name"), r.get("last_name")
		)

	rows.sort(
		key=lambda r: (
			(r.get("last_name") or "").lower(),
			(r.get("first_name") or "").lower(),
			(r.get("middle_name") or "").lower(),
		)
	)

	return rows
