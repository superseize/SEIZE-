import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useBusinessData } from '@/hooks/useBusinessData';
import { useToast } from '@/hooks/use-toast';
import { 
  Building2, Users, Download, Upload,
  Lock, Save, UserPlus 
} from 'lucide-react';

export function Settings() {
  const { settings, updateSettings, salesmen, addSalesman, exportData, importData } = useBusinessData();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [companyForm, setCompanyForm] = useState({
    name: settings.name,
    address: settings.address,
    phone: settings.phone,
    email: settings.email,
    taxRate: settings.taxRate,
    invoicePrefix: settings.invoicePrefix,
  });

  const [showAddSalesman, setShowAddSalesman] = useState(false);
  const [salesmanForm, setSalesmanForm] = useState({
    name: '',
    phone: '',
    region: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  const handleSaveCompany = () => {
    updateSettings({
      ...settings,
      ...companyForm,
    });
    toast({ title: 'Success', description: 'Company settings saved' });
  };

  const handleAddSalesman = () => {
    if (!salesmanForm.name.trim() || !salesmanForm.phone.trim()) {
      toast({ title: 'Error', description: 'Name and phone are required', variant: 'destructive' });
      return;
    }

    addSalesman({
      name: salesmanForm.name.trim(),
      phone: salesmanForm.phone.trim(),
      region: salesmanForm.region.trim(),
    });

    toast({ title: 'Success', description: 'Salesman added successfully' });
    setSalesmanForm({ name: '', phone: '', region: '' });
    setShowAddSalesman(false);
  };

  const handleBackup = () => {
    const data = exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast({ title: 'Success', description: 'Backup downloaded' });
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        importData(data);
        toast({ title: 'Success', description: 'Data restored successfully' });
        window.location.reload();
      } catch (error) {
        toast({ title: 'Error', description: 'Invalid backup file', variant: 'destructive' });
      }
    };
    reader.readAsText(file);
  };

  const handleChangePassword = () => {
    if (passwordForm.new !== passwordForm.confirm) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    // In a real app, this would verify current password and update
    toast({ title: 'Success', description: 'Password changed successfully' });
    setPasswordForm({ current: '', new: '', confirm: '' });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Settings</h1>
      </div>

      <Tabs defaultValue="company">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="salesmen">Salesmen</TabsTrigger>
          <TabsTrigger value="backup">Backup & Restore</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        {/* Company Settings */}
        <TabsContent value="company" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Company Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={companyForm.name}
                    onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                    placeholder="Company name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    value={companyForm.phone}
                    onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                    placeholder="Phone number"
                  />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Address</Label>
                  <Input
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                    placeholder="Company address"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={companyForm.email}
                    onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                    placeholder="Email address"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Default Tax Rate (%)</Label>
                  <Input
                    type="number"
                    value={companyForm.taxRate}
                    onChange={(e) => setCompanyForm({ ...companyForm, taxRate: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Invoice Prefix</Label>
                  <Input
                    value={companyForm.invoicePrefix}
                    onChange={(e) => setCompanyForm({ ...companyForm, invoicePrefix: e.target.value })}
                    placeholder="INV"
                  />
                </div>
              </div>
              <Button onClick={handleSaveCompany}>
                <Save className="w-4 h-4 mr-2" /> Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Salesmen */}
        <TabsContent value="salesmen" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowAddSalesman(true)}>
              <UserPlus className="w-4 h-4 mr-2" /> Add Salesman
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Salesmen ({salesmen.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-3 px-4">Name</th>
                      <th className="text-left py-3 px-4">Phone</th>
                      <th className="text-left py-3 px-4">Region</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesmen.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-center py-8 text-gray-500">
                          No salesmen added yet
                        </td>
                      </tr>
                    ) : (
                      salesmen.map((s) => (
                        <tr key={s.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium">{s.name}</td>
                          <td className="py-3 px-4">{s.phone}</td>
                          <td className="py-3 px-4">{s.region}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backup & Restore */}
        <TabsContent value="backup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5" />
                Backup Data
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">
                Download a complete backup of all your data including customers, products, invoices, payments, and settings.
              </p>
              <Button onClick={handleBackup}>
                <Download className="w-4 h-4 mr-2" /> Download Backup
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Restore Data
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">
                Restore your data from a previous backup file. This will replace all current data.
              </p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleRestore}
                accept=".json"
                className="hidden"
              />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" /> Select Backup File
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Current Password</Label>
                <Input
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                  placeholder="Enter current password"
                />
              </div>
              <div className="space-y-2">
                <Label>New Password</Label>
                <Input
                  type="password"
                  value={passwordForm.new}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })}
                  placeholder="Enter new password"
                />
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  placeholder="Confirm new password"
                />
              </div>
              <Button onClick={handleChangePassword}>
                <Lock className="w-4 h-4 mr-2" /> Change Password
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Salesman Dialog */}
      <Dialog open={showAddSalesman} onOpenChange={setShowAddSalesman}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Salesman</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={salesmanForm.name}
                onChange={(e) => setSalesmanForm({ ...salesmanForm, name: e.target.value })}
                placeholder="Salesman name"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input
                value={salesmanForm.phone}
                onChange={(e) => setSalesmanForm({ ...salesmanForm, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>Region</Label>
              <Input
                value={salesmanForm.region}
                onChange={(e) => setSalesmanForm({ ...salesmanForm, region: e.target.value })}
                placeholder="Region/Area"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddSalesman(false)}>Cancel</Button>
            <Button onClick={handleAddSalesman}>Add Salesman</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
