# Hostinger MySQL Connection Guide

## Common Connection Issues and Solutions

### 1. **Finding Your MySQL Port Number**

For **Hostinger MySQL**, the default port is: **3306**

You can find this information in:
- Hostinger Control Panel → Databases → MySQL Databases
- Your hosting account's database connection details
- Most hosting providers use the standard MySQL port: **3306**

### 2. **Finding Your MySQL Host**

The host address is typically one of these formats:
- `localhost` (if connecting from the same server)
- `mysql.yourdomain.com`
- `server123.hostinger.com`
- An IP address like `192.168.1.100`

**Where to find it:**
- Hostinger Control Panel → Databases → MySQL Databases
- Look for "MySQL Hostname" or "Server Address"

### 3. **Access Denied Errors**

If you're getting "Access denied" errors, check:

#### A. **Username Format**
Hostinger MySQL usernames are usually in format:
- `u123456789_dbuser` (with account prefix)
- NOT just `dbuser`

#### B. **Password**
- Make sure you're using the correct MySQL password
- This is different from your Hostinger account password
- You can reset it in: Control Panel → Databases → MySQL Databases

#### C. **Remote Access Permissions**
By default, MySQL users are only allowed to connect from `localhost`. To allow remote connections:

1. Go to Hostinger Control Panel → Databases
2. Click on "Remote MySQL"
3. Add your IP address to the allowed list
4. Or use `%` to allow from any IP (not recommended for production)

#### D. **Database Exists**
- Verify the database name is correct
- Check: Control Panel → Databases → MySQL Databases
- Database names often have a prefix like `u123456789_dbname`

### 4. **Connection Timeout Errors**

If you get timeout errors:
- Check if your firewall is blocking port 3306
- Verify you've added your IP to Remote MySQL access list
- Some hosting providers block external database connections for security

### 5. **Complete Connection Example**

```javascript
{
  "type": "mysql",
  "host": "mysql.yourdomain.com",  // or server IP
  "port": "3306",                   // Default MySQL port
  "database": "u123456789_mydb",    // Full database name with prefix
  "username": "u123456789_dbuser",  // Full username with prefix
  "password": "your_mysql_password" // Your MySQL password
}
```

### 6. **Testing Connection from Command Line**

You can test your connection outside of the app:

```bash
# Windows (using MySQL client)
mysql -h mysql.yourdomain.com -P 3306 -u u123456789_dbuser -p u123456789_mydb

# Then enter your password when prompted
```

### 7. **Hostinger-Specific Notes**

- **Free Hosting**: May not allow remote MySQL connections
- **Shared Hosting**: May require IP whitelisting
- **Business/Premium Plans**: Usually support remote MySQL
- **Check your plan**: Control Panel → Account Details

### 8. **Security Best Practices**

1. **Don't use root user** - Create a specific user for your app
2. **Use strong passwords** - At least 16 characters
3. **Whitelist specific IPs** - Don't use `%` in production
4. **Use SSL connections** - If supported by your hosting
5. **Limit user permissions** - Only grant necessary privileges

### 9. **Common Error Messages**

| Error | Likely Cause | Solution |
|-------|--------------|----------|
| `ER_ACCESS_DENIED_ERROR` | Wrong username/password | Check credentials |
| `ECONNREFUSED` | Server not running or port blocked | Check firewall, verify MySQL is running |
| `ETIMEDOUT` | Connection timeout | Add your IP to Remote MySQL whitelist |
| `ENOTFOUND` | Wrong host address | Verify hostname in control panel |
| `ER_BAD_DB_ERROR` | Database doesn't exist | Check database name with prefix |

### 10. **Quick Checklist**

Before testing connection, verify:
- [ ] Correct host address from Hostinger control panel
- [ ] Port is set to **3306**
- [ ] Username includes account prefix (e.g., `u123456789_`)
- [ ] Database name includes account prefix
- [ ] Your IP is whitelisted in Remote MySQL settings
- [ ] MySQL password is correct (not your Hostinger login password)
- [ ] Your hosting plan supports remote MySQL connections

## Need More Help?

1. **Check Hostinger Documentation**: https://support.hostinger.com/
2. **Contact Hostinger Support**: Via your control panel
3. **Check MySQL Error Logs**: In your hosting control panel
4. **Test with MySQL Workbench**: To isolate connection issues

---

**Note**: This application now shows detailed error messages to help you diagnose connection issues more easily.
