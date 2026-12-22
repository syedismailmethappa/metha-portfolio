from django.contrib import admin

from .models import ContactMessage

admin.site.site_header = 'Portfolio admin'
admin.site.site_title = 'Portfolio'
admin.site.index_title = 'Contact messages'


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'subject', 'preview', 'created_at')
    search_fields = ('name', 'email', 'subject', 'message')
    list_filter = ('created_at',)
    date_hierarchy = 'created_at'
    readonly_fields = ('name', 'email', 'subject', 'message', 'created_at')
    ordering = ('-created_at',)

    @admin.display(description='Message')
    def preview(self, obj):
        text = obj.message
        return text if len(text) <= 72 else f'{text[:72]}...'

    def has_add_permission(self, request):
        return False
