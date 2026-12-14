$(document).on('app_ready', function () {
    if (frappe.session.user === "Guest") return;

    frappe.router.once('change', add_delegation_menu);
    $(document).one("form-load form-rename", add_delegation_menu);

    // Наблюдатель за появлением/пересозданием меню делегирования
    const observer = new MutationObserver(() => {
        const $menu = $('.delegation-menu .dropdown-menu');
        if ($menu.length && !$menu.find('.delegation-search').length) {
            attach_delegation_search($menu);
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
});

const add_delegation_menu = () => {
    let current_page = frappe.ui.pages[Object.keys(frappe.ui.pages)[0]];

    if (current_page) {
        frappe.router.off('change', add_delegation_menu);
        $(document).off("form-load form-rename", add_delegation_menu);
    } else {
        return;
    }

    $('.delegation-menu').remove();

    frappe.call({
        method: "dinext_deputies.api.get_delegatable_users",
        callback: function (r) {
            const users = r.message || [];

            if (users.length) {
                let group = current_page.add_custom_button_group(
                    __("Login as.."),
                    "users",
                    $(".navbar-collapse form")
                );
                group.parent().addClass('delegation-menu');
                group.parent().find(".visible-xs").removeClass("visible-xs").addClass("d-md-none");
                group.parent().css("position", "relative");

                users.forEach(user => {
                    current_page.add_custom_menu_item(group, user.display_name, () => {
                        frappe.prompt({
                            fieldname: "reason",
                            fieldtype: "Small Text",
                            label: __("Comment"),
                            reqd: 1,
                            description: __("A notification will be sent to the user")
                        }, (values) => {
                            frappe.call({
                                method: "frappe.core.doctype.user.user.impersonate",
                                args: { user: user.name, reason: values.reason },
                                callback: () => location.reload()
                            });
                        }, __("Login as {0}", [user.display_name]), __("Continue"));
                    }, true);
                });

                // На случай, если наблюдатель ещё не успел сработать
                setTimeout(() => {
                    const $menu = $('.delegation-menu .dropdown-menu');
                    if ($menu.length && !$menu.find('.delegation-search').length) {
                        attach_delegation_search($menu);
                    }
                }, 0);
            }
        }
    });
};

function attach_delegation_search($menu) {
    const $search = $(`
        <div class="delegation-search px-2 py-1" style="width:100%;box-sizing:border-box;">
            <input type="text" class="form-control input-xs"
                   style="width:100%;max-width:100%;box-sizing:border-box;display:block;"
                   placeholder="${__("Search user...")}">
        </div>
    `);

    $menu.prepend($search);

    const $input = $search.find('input');

    $input.on('input', function () {
        const query = $(this).val().toLowerCase().trim();

        $menu.find('a, button')
            .not('.delegation-search *')
            .each(function () {
                if ($(this).hasClass('dropdown-divider') ||
                    $(this).hasClass('dropdown-header')) {
                    return;
                }

                const text = $(this).text().toLowerCase();
                $(this).toggle(!query || text.includes(query));
            });
    });

    $search.on('click', function (e) {
        e.stopPropagation();
    });

    $menu.closest('.dropdown').on('shown.bs.dropdown', function () {
        $input.trigger('focus');
    });
}
