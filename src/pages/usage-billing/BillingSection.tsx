import type { MouseEvent } from "react";
import {
  Accordion,
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCalendar,
  IconChevronDown,
  IconCreditCard,
  IconDownload,
  IconExternalLink,
  IconFileInvoice,
  IconWallet,
} from "@tabler/icons-react";
import type { InvoiceItem } from "../../api/usageBillingApi";
import { useTranslation } from "../../store/language/language.store";

export interface BillingItem {
  item: string;
  detail: string;
  cost: number;
}

const formatPeriodMonth = (periodStr: string, lang = "en") => {
  if (!periodStr) return "";
  const [year, month] = periodStr.split("-").map(Number);
  if (year && month) {
    const d = new Date(year, month - 1, 1);
    return d.toLocaleString(lang === "uk" ? "uk-UA" : "en-US", {
      month: "long",
      year: "numeric",
    });
  }
  return periodStr;
};

const getCurrentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

interface Props {
  curtLang: string;

  // Outstanding invoices
  pendingInvoices: InvoiceItem[];
  pdfUrls: Record<string, string>;
  loadingPdfPeriods: Record<string, boolean>;
  downloadingPeriod: string | null;
  onAccordionChange: (activeIds: string | string[] | null) => void;
  onDownloadInvoice: (e: MouseEvent, periodStr: string) => void;
  onPayBill: () => void;

  // Daily breakdown
  loadingPeriod: boolean;
  billingItems: BillingItem[];
  accruedFrom?: string;
  accruedThrough?: string;

  // Summary card
  periodSelectOptions: { value: string; label: string }[];
  selectedPeriod: string;
  onPeriodChange: (val: string | null) => void;
  totalEstimatedCost: number;
  isInvoiceGenerated: boolean;
  selectedPeriodHasInvoice: boolean;
}

export default function BillingSection({
  curtLang,
  pendingInvoices,
  pdfUrls,
  loadingPdfPeriods,
  downloadingPeriod,
  onAccordionChange,
  onDownloadInvoice,
  onPayBill,
  loadingPeriod,
  billingItems,
  accruedFrom,
  accruedThrough,
  periodSelectOptions,
  selectedPeriod,
  onPeriodChange,
  totalEstimatedCost,
  isInvoiceGenerated,
  selectedPeriodHasInvoice,
}: Props) {
  const { translation } = useTranslation();

  const hasMultiplePeriods = periodSelectOptions.length > 1;

  const showPeriodDownload =
    Boolean(selectedPeriod) &&
    selectedPeriod < getCurrentPeriod() &&
    !selectedPeriodHasInvoice;

  return (
    <Accordion.Item value="billing" className="accordion-item">
      <Accordion.Control
        icon={
          <ThemeIcon variant="light" color="teal" radius="md" size={32}>
            <IconCreditCard size={18} />
          </ThemeIcon>
        }
      >
        <div>
          <Text fw={700} size="md" c="white">
            {translation(
              "account_billing.accordionBillingTitle",
              "Billing & Invoices",
            )}
          </Text>
          <Text size="xs" c="dimmed">
            {translation(
              "account_billing.accordionBillingDesc",
              "Monthly charges, variable utility usage, and payment checkout",
            )}
          </Text>
        </div>
      </Accordion.Control>

      <Accordion.Panel>
        <Stack gap="lg">
          {/* OUTSTANDING INVOICES */}
          {pendingInvoices.length > 0 && (
            <Paper withBorder radius="md" p="md" className="billing-alert">
              <Group justify="space-between" align="center" mb="xs">
                <Group gap="xs">
                  <ThemeIcon color="red" variant="light" radius="xl" size={26}>
                    <IconAlertCircle size={16} />
                  </ThemeIcon>
                  <Text fw={700} size="sm" c="red.2">
                    {translation(
                      "account_billing.titlePendingBills",
                      "Outstanding Invoices",
                    )}
                  </Text>
                  <Badge color="red" size="sm" variant="filled">
                    {pendingInvoices.length}{" "}
                    {translation("account_billing.txtDue", "Due")}
                  </Badge>
                </Group>
              </Group>

              <Accordion
                variant="separated"
                radius="md"
                onChange={onAccordionChange}
              >
                {pendingInvoices.map((inv) => {
                  const outstanding = parseFloat(
                    inv.amount_outstanding || inv.total_due || "0",
                  ).toFixed(2);
                  const currentInvoicePdfUrl =
                    pdfUrls[inv.period] || inv.pdf?.url;
                  const isPdfLoading = Boolean(loadingPdfPeriods[inv.period]);

                  return (
                    <Accordion.Item key={inv.invoice_id} value={inv.invoice_id}>
                      <Accordion.Control>
                        <Group
                          justify="space-between"
                          align="center"
                          wrap="wrap"
                          gap="xs"
                          w="100%"
                          pr="xs"
                        >
                          <Stack gap={2}>
                            <Group gap="xs">
                              <Text fw={700} size="sm" c="white">
                                {formatPeriodMonth(inv.period, curtLang)}
                              </Text>
                              <Badge size="xs" color="red" variant="light">
                                {translation(
                                  "account_billing.txtUnpaid",
                                  "Unpaid",
                                )}
                              </Badge>
                            </Group>
                            {inv.due_at && (
                              <Text size="xs" c="dimmed">
                                {translation("account_billing.lblDue", "Due")}:{" "}
                                {new Date(inv.due_at).toLocaleDateString()}
                              </Text>
                            )}
                          </Stack>

                          <Group
                            gap="sm"
                            wrap="wrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Text fw={700} size="sm" c="red.3">
                              ${outstanding}
                            </Text>

                            <Tooltip
                              label={translation(
                                "account_billing.btnDownloadPdf",
                                "Download Invoice PDF",
                              )}
                              withArrow
                            >
                              <ActionIcon
                                variant="light"
                                color="white"
                                size="md"
                                radius="md"
                                loading={downloadingPeriod === inv.period}
                                onClick={(e) =>
                                  onDownloadInvoice(e, inv.period)
                                }
                              >
                                <IconDownload size={16} />
                              </ActionIcon>
                            </Tooltip>

                            <Button
                              size="xs"
                              color="green"
                              radius="md"
                              leftSection={<IconWallet size={14} />}
                              onClick={(e) => {
                                e.stopPropagation();
                                onPayBill();
                              }}
                            >
                              {translation(
                                "account_billing.btnPayNow",
                                "Pay Now",
                              )}
                            </Button>
                          </Group>
                        </Group>
                      </Accordion.Control>

                      <Accordion.Panel>
                        <Divider mb="sm" />
                        <Stack gap="sm">
                          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                            <Paper
                              p="xs"
                              radius="md"
                              withBorder
                              className="billing-box"
                            >
                              <Text size="xs" c="dimmed">
                                {translation(
                                  "account_billing.lblChatAccountsCost",
                                  "Chat Accounts",
                                )}
                              </Text>
                              <Text fw={700} size="sm">
                                $
                                {parseFloat(
                                  inv.cost?.chat_accounts || "0",
                                ).toFixed(2)}
                              </Text>
                            </Paper>

                            <Paper
                              p="xs"
                              radius="md"
                              withBorder
                              className="billing-box"
                            >
                              <Text size="xs" c="dimmed">
                                {translation(
                                  "account_billing.lblStorageCost",
                                  "Storage",
                                )}
                              </Text>
                              <Text fw={700} size="sm">
                                $
                                {parseFloat(inv.cost?.storage || "0").toFixed(
                                  2,
                                )}
                              </Text>
                            </Paper>

                            <Paper
                              p="xs"
                              radius="md"
                              withBorder
                              className="billing-box"
                            >
                              <Text size="xs" c="dimmed">
                                {translation(
                                  "account_billing.lblDaysAccrued",
                                  "Days Accrued",
                                )}
                              </Text>
                              <Text fw={700} size="sm">
                                {inv.days_accrued}{" "}
                                {translation("account_billing.txtDays", "days")}
                              </Text>
                            </Paper>

                            <Paper
                              p="xs"
                              radius="md"
                              withBorder
                              className="billing-alert-sm"
                            >
                              <Text size="xs" c="red.2" fw={600}>
                                {translation(
                                  "account_billing.lblTotalOutstanding",
                                  "Outstanding",
                                )}
                              </Text>
                              <Text fw={800} size="sm" c="red.3">
                                ${outstanding}
                              </Text>
                            </Paper>
                          </SimpleGrid>

                          {/* PDF preview */}
                          <Paper
                            withBorder
                            radius="md"
                            p="xs"
                            className="billing-box"
                          >
                            <Group
                              justify="space-between"
                              align="center"
                              mb="xs"
                            >
                              <Group gap="xs">
                                <ThemeIcon
                                  size={24}
                                  radius="md"
                                  color="indigo"
                                  variant="light"
                                >
                                  <IconFileInvoice size={14} />
                                </ThemeIcon>
                                <Text size="xs" fw={700}>
                                  {translation(
                                    "account_billing.titleInvoicePdfPreview",
                                    "Invoice Document Preview",
                                  )}
                                </Text>
                              </Group>

                              {currentInvoicePdfUrl && (
                                <Button
                                  component="a"
                                  href={currentInvoicePdfUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  variant="subtle"
                                  size="compact-xs"
                                  color="white"
                                  rightSection={<IconExternalLink size={12} />}
                                >
                                  {translation(
                                    "account_billing.btnOpenInNewTab",
                                    "Open in new tab",
                                  )}
                                </Button>
                              )}
                            </Group>

                            {isPdfLoading ? (
                              <div className="billing-pdf-state">
                                <Loader size="sm" color="white" />
                                <Text size="xs" c="dimmed">
                                  {translation(
                                    "account_billing.loadingInvoicePdf",
                                    "Loading invoice PDF...",
                                  )}
                                </Text>
                              </div>
                            ) : currentInvoicePdfUrl ? (
                              <div className="billing-pdf-frame">
                                <iframe
                                  src={currentInvoicePdfUrl}
                                  title={`Invoice-${inv.period}`}
                                  width="100%"
                                  height="100%"
                                  style={{ border: "none" }}
                                />
                              </div>
                            ) : (
                              <div className="billing-pdf-state">
                                <Text size="xs" c="dimmed">
                                  {translation(
                                    "account_billing.txtPdfNotAvailable",
                                    "Invoice PDF preview is not available.",
                                  )}
                                </Text>
                                <Button
                                  size="xs"
                                  variant="light"
                                  color="white"
                                  leftSection={<IconDownload size={14} />}
                                  onClick={(e) =>
                                    onDownloadInvoice(e, inv.period)
                                  }
                                >
                                  {translation(
                                    "account_billing.btnDownloadPdf",
                                    "Download Invoice PDF",
                                  )}
                                </Button>
                              </div>
                            )}
                          </Paper>
                        </Stack>
                      </Accordion.Panel>
                    </Accordion.Item>
                  );
                })}
              </Accordion>
            </Paper>
          )}

          {/* DAILY UTILITY BREAKDOWN */}
          <Paper withBorder radius="md" p="md" style={{ position: "relative" }}>
            {loadingPeriod && (
              <div className="billing-overlay">
                <Loader size="sm" color="white" />
              </div>
            )}

            {/* Title + billing cycle controls (wrap on mobile) */}
            <Group justify="space-between" align="center" mb="sm" gap="sm">
              <Title order={5}>
                {translation(
                  "account_billing.titleDailyBreakdown",
                  "Daily Utility Breakdown",
                )}
              </Title>

              <Group gap="xs" wrap="wrap">
                <Text
                  fw={600}
                  size="xs"
                  c="dimmed"
                  tt="uppercase"
                  visibleFrom="sm"
                >
                  {translation(
                    "account_billing.lblBillingCycle",
                    "Billing Cycle",
                  )}
                </Text>

                {accruedFrom && accruedThrough && (
                  <Badge
                    size="lg"
                    variant="light"
                    radius="sm"
                    className="billing-chip"
                    leftSection={<IconCalendar size={14} />}
                    styles={{
                      root: {
                        height: 28,
                        fontSize: 12,
                        paddingInline: 12,
                      },
                      label: {
                        fontWeight: 500,
                      },
                    }}
                  >
                    {accruedFrom} — {accruedThrough}
                  </Badge>
                )}

                <Group gap={6} wrap="nowrap">
                  <Select
                    size="xs"
                    w={160}
                    data={periodSelectOptions}
                    value={selectedPeriod}
                    onChange={onPeriodChange}
                    leftSection={<IconCalendar size={13} />}
                    rightSection={
                      hasMultiplePeriods ? <IconChevronDown size={14} /> : <></>
                    }
                    rightSectionPointerEvents="none"
                    allowDeselect={false}
                    classNames={{
                      dropdown: "billing-dropdown",
                      option: "billing-option",
                    }}
                    styles={{
                      input: { fontWeight: 600, fontSize: "12px" },
                    }}
                  />

                  {showPeriodDownload && (
                    <Tooltip
                      label={translation(
                        "account_billing.btnDownloadPdf",
                        "Download Invoice PDF",
                      )}
                      withArrow
                    >
                      <ActionIcon
                        variant="light"
                        color="white"
                        size="lg"
                        radius="md"
                        loading={downloadingPeriod === selectedPeriod}
                        onClick={(e) => onDownloadInvoice(e, selectedPeriod)}
                        aria-label={translation(
                          "account_billing.btnDownloadPdf",
                          "Download Invoice PDF",
                        )}
                      >
                        <IconDownload size={16} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
              </Group>
            </Group>

            {/* Desktop / tablet: table */}
            <Table verticalSpacing="sm" visibleFrom="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>
                    {translation("account_billing.thBilledItem", "Billed Item")}
                  </Table.Th>
                  <Table.Th>
                    {translation(
                      "account_billing.thActivityRate",
                      "Activity / Rate",
                    )}
                  </Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>
                    {translation(
                      "account_billing.thCurrentCost",
                      "Current Cost ($)",
                    )}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {billingItems.map((item, idx) => (
                  <Table.Tr key={idx}>
                    <Table.Td fw={500}>{item.item}</Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {item.detail}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ textAlign: "right" }} fw={600}>
                      ${item.cost.toFixed(2)}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>

            <Stack gap="xs" hiddenFrom="sm">
              {billingItems.map((item, idx) => (
                <div key={idx} className="billing-mobile-item">
                  <Group
                    justify="space-between"
                    align="flex-start"
                    wrap="nowrap"
                    gap="sm"
                  >
                    <div style={{ minWidth: 0 }}>
                      <Text fw={600} size="sm">
                        {item.item}
                      </Text>
                      <Text size="xs" c="dimmed" mt={2}>
                        {item.detail}
                      </Text>
                    </div>
                    <Text fw={700} size="sm" style={{ whiteSpace: "nowrap" }}>
                      ${item.cost.toFixed(2)}
                    </Text>
                  </Group>
                </div>
              ))}
            </Stack>

            <Divider mt="sm" />

            <Group justify="flex-end" wrap="wrap" mt="sm">
              <Stack gap="sm" align="flex-end">
                <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                  {translation(
                    "account_billing.txtCurrentAccruedCost",
                    "Current Accrued Cost",
                  )}
                </Text>
                <Title order={2}>${totalEstimatedCost.toFixed(2)}</Title>
                {!isInvoiceGenerated && (
                  <Badge
                    size="sm"
                    variant="light"
                    radius="sm"
                    className="billing-chip"
                    leftSection={<IconAlertCircle size={12} />}
                  >
                    {translation(
                      "account_billing.txtInvoiceNotGenerated",
                      "Invoice not generated yet",
                    )}
                  </Badge>
                )}
              </Stack>
            </Group>
          </Paper>
        </Stack>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
