const cds = require('@sap/cds');

module.exports = async (srv) => {

    const { Departments, PurchaseRequests } = srv.entities;

    srv.before('CREATE', 'PurchaseRequests', async (req) => {
        console.log("Incoming req.data:", req.data);
        //const { department_ID, totalAmount } = req.data;
        const department_ID = req.data.department_ID;
        const purchaseAmount = Number(req.data.totalAmount);
        console.log("department_ID ", department_ID);



        if (!department_ID) {
            return req.error(400, 'Department ID is missing');
        }

        if (!purchaseAmount || purchaseAmount <= 0) {
            return req.error(400, 'Invalid total amount');
        }

        const dept = await SELECT.one
            .from(Departments)
            .where({ ID: department_ID });

        if (!dept) {
            return req.error(400, 'Department not found');
        }

        const totalBudget = dept.totalBudget || 0;
        const usedBudget = dept.usedBudget || 0;
        const remainingBudget = totalBudget - usedBudget;

        console.log("Total Budget:", totalBudget);
        console.log("Used Budget:", usedBudget);
        console.log("Remaining Budget:", remainingBudget);
        console.log("Requested Amount:", purchaseAmount);

        console.log("Remaining Budget:", remainingBudget);

        req.data.overBudget = remainingBudget < purchaseAmount;
    });

    srv.before('UPDATE', 'PurchaseRequests', async (req) => {

        const existing = await SELECT.one
            .from('PurchaseRequests')
            .where({ ID: req.data.ID });

        if (!existing) return;

        if (existing.status !== 'Approved' && req.data.status === 'Approved') {

            const dept = await SELECT.one
                .from('Departments')
                .where({ ID: existing.department_ID });

            const newUsedBudget =
                Number(dept.usedBudget) + Number(existing.totalAmount);

            console.log("newUsedBudget")

            await UPDATE('Departments')
                .set({ usedBudget: newUsedBudget })
                .where({ ID: dept.ID });
        }
    });



    srv.after('CREATE', 'PurchaseRequests', async (data, req) => {

        const LOG = cds.log('SBPA-Workflow');

        try {

            LOG.info("🚀 Starting SBPA Workflow Trigger...");
            console.log(data)
            // Validate required data
            if (!data.ID || !data.department_ID || !data.totalAmount) {
                LOG.error("❌ Missing required workflow context data", data);
                return;
            }

//             let workflowPayload2123 = {
                
//     "definitionId": "us10.7591f9e4trial.purchaseorderapprovalworkflow.purchaseOrderApproval",
//     "context": {
//         "requestername": "",
//         "employeeid": "",
//         "department": "",
//         "email": "",
//         "category": "",
//         "itemdescription": "",
//         "quantity": 0,
//         "unitprice": 0,
//         "totalamount": 0,
//         "vendorname": "",
//         "vendorcontact": "",
//         "justification": "",
//         "urgencyindex": "",
//         "overbudget": false,
//         "status": "",
//         "requestid": ""
//     }
// }
            


            let workflowPayload={
                definitionId: "us10.7591f9e4trial.purchaseorderapprovalworkflow.purchaseOrderApproval",
                context: {
                     requestid: data.ID,

                    requestername: data.requesterName,
                    employeeid: data.employeeId,
                    email: data.email,
                    department: data.department_ID,

                    category: data.category,
                    itemdescription: data.itemDescription,
                    quantity: data.quantity,
                    unitprice: data.unitPrice,
                    totalamount: data.totalAmount,

                    vendorname: data.vendorName,
                    vendorcontact: data.vendorContact,
                    justification: data.justification,
                    urgencyindex: data.urgency,

                    overbudget: data.overBudget,
                    status: "Pending"
                }
            };
            // LOG.info("📦 Workflow Payload:", workflowPayload2123);

            LOG.info("📦 Workflow Payload:", workflowPayload);

            // Connect to destination
            const destination = await cds.connect.to('Sales_SBPA');

            if (!destination) {
                throw new Error("Destination 'Sales_SBPA' not found");
            }

            LOG.info("🔗 Connected to destination: Sales_SBPA");

            // Call SBPA Workflow API
            const response = await destination.post(
                '/workflow/rest/v1/workflow-instances',
                workflowPayload
            );

            LOG.info("✅ Workflow Triggered Successfully");
            LOG.debug("📨 Workflow Response:", response);

        } catch (error) {

            LOG.error("❌ Error while triggering SBPA workflow");

            // Print detailed error info
            LOG.error("Error Message:", error.message);
            LOG.error("Stack Trace:", error.stack);

            if (error.response) {
                LOG.error("Response Data:", error.response.data);
            }

            // Optional: Throw user-friendly error
            req.error({
                code: "WORKFLOW_TRIGGER_FAILED",
                message: "Unable to trigger approval workflow. Please contact administrator."
            });
        }
    });


    srv.on('triggerWorkflow', async (data, req) => {
        const LOG = cds.log('SBPA-Workflow');

        console.log("Starting SBPA Workflow");

        LOG.info("🚀 Starting SBPA Workflow Trigger...");

        const workflowPayload = {
            definitionId: "us10.7591f9e4trial.purchaseorderapprovalworkflow.purchaseOrderApproval",
            context: {
                "requestername": "",
                "employeeid": "",
                "department": "",
                "email": "",
                "category": "",
                "itemdescription": "",
                "quantity": 0,
                "unitprice": 0,
                "totalamount": 0.00,
                "vendorname": "",
                "vendorcontact": "",
                "justification": "",
                "urgencyindex": "Normal"
            }
        };

        const destination = await cds.connect.to('Sales_SBPA');
        await destination.post('/workflow/rest/v1/workflow-instances', workflowPayload);
        console.log("✅ Workflow Triggered Successfully");

    });


}
