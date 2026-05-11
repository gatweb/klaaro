import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

// Register a basic font
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFq.ttf', fontStyle: 'normal', fontWeight: 'normal' },
  ]
});

export const InvoicePDF = ({ invoiceData, userProfile }: { invoiceData: any, userProfile: any }) => {
    // Get primary color from user profile, fallback to blue-600
    const primaryColor = userProfile?.brand_color || '#2563eb';

    const styles = StyleSheet.create({
        page: { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#333' },
        header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
        title: { fontSize: 24, fontWeight: 'bold', color: primaryColor, marginBottom: 5 },
        label: { fontSize: 10, color: '#666', textTransform: 'uppercase', marginBottom: 2 },
        value: { fontSize: 10, marginBottom: 10 },
        section: { marginBottom: 30 },
        table: { width: '100%', marginTop: 20 },
        tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 5, marginBottom: 5 },
        tableRow: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
        col1: { width: '40%' },
        col2: { width: '15%', textAlign: 'center' },
        col3: { width: '15%', textAlign: 'center' },
        col4: { width: '15%', textAlign: 'center' },
        col5: { width: '15%', textAlign: 'right' },
        bold: { fontWeight: 'bold' },
        totalBox: { alignSelf: 'flex-end', width: '40%', marginTop: 20, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 },
        totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
        totalAmount: { fontSize: 14, fontWeight: 'bold', color: primaryColor }
    });

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.title}>{userProfile?.company_name || 'Mon Entreprise'}</Text>
                        <Text>{userProfile?.address || 'Adresse non renseignée'}</Text>
                        <Text>TVA : {userProfile?.vat_number || 'TVA non renseignée'}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.title, { color: '#333' }]}>FACTURE</Text>
                        <Text>{invoiceData.invoice_number}</Text>
                        <Text>{invoiceData.invoice_date}</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.label}>Facturé à :</Text>
                    <Text style={styles.bold}>{invoiceData.supplier_name}</Text>
                    {invoiceData.supplier_address && <Text>{invoiceData.supplier_address}</Text>}
                    {invoiceData.supplier_vat && <Text>TVA : {invoiceData.supplier_vat}</Text>}
                </View>

                <View style={styles.table}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.label, styles.col1]}>Description</Text>
                        <Text style={[styles.label, styles.col2]}>Qté</Text>
                        <Text style={[styles.label, styles.col3]}>P.U.</Text>
                        <Text style={[styles.label, styles.col4]}>TVA</Text>
                        <Text style={[styles.label, styles.col5]}>Total</Text>
                    </View>
                    
                    {(invoiceData.items || []).map((item: any, idx: number) => (
                        <View key={idx} style={styles.tableRow}>
                            <Text style={styles.col1}>{item.description}</Text>
                            <Text style={styles.col2}>{item.quantity}</Text>
                            <Text style={styles.col3}>{item.unit_price}€</Text>
                            <Text style={styles.col4}>{item.tax_rate}%</Text>
                            <Text style={styles.col5}>{item.total}€</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.totalBox}>
                    <View style={styles.totalRow}>
                        <Text>Total HT</Text>
                        <Text>{(invoiceData.total_amount - invoiceData.tax_amount).toFixed(2)}€</Text>
                    </View>
                    <View style={styles.totalRow}>
                        <Text>TVA</Text>
                        <Text>{invoiceData.tax_amount.toFixed(2)}€</Text>
                    </View>
                    <View style={styles.totalRow}>
                        <Text style={styles.bold}>Total TTC</Text>
                        <Text style={styles.totalAmount}>{invoiceData.total_amount.toFixed(2)}€</Text>
                    </View>
                </View>
            </Page>
        </Document>
    );
};
