sap.ui.define([
    "sap/ui/base/ManagedObject",
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobxModel/MobxModel"
], function(ManagedObject, MobxModel) {
    "use strict";

    return ManagedObject.extend("sg.gov.jtc.JTC-InvoiceApp.controller.EmailDialog", {

        constructor: function(oView) {
            this.view = oView;
        },

        exit: function() {
            this.takedownObservable();
        },

        handleAfterClose: function() {
            this.takedownObservable();
        },

        open: function(mParameters) {
            return new Promise((resolve) => {
                // Create dialog
                this.setupObservable(mParameters)
                    .then(() => {
                        if (!this.EmailDialog) {
                            this.EmailDialog = sap.ui.xmlfragment(
                                "sg.gov.jtc.JTC-InvoiceApp.view.EmailDialog",
                                this
                            );
                            this.EmailDialog.addStyleClass(this.view.getController().getOwnerComponent().getContentDensityClass());
                            this.view.addDependent(this.EmailDialog);
                        }
                        this.EmailDialog.setModel(this.model, "email");
                        this.EmailDialog.open("");
                        this.resolveOpenPromise = resolve;
                    })
                    .catch(sError => {
                        resolve(false);
                    });
            });
        },

        handleEmail: function() {
            //Return true to signal to do actual email
            this.resolveOpenPromise({
                email: true,
                vFrom: this.emailState.vFrom,
                vTo: this.emailState.vTo,
                vCC: this.emailState.vCC,
                vSubject: this.emailState.vSubject,
                vBody: this.emailState.vBody
            });
            this.EmailDialog.close();
        },

        handleClose: function() {
            //Return false to signal not to email
            this.resolveOpenPromise({
                email: false,
                postingDate: undefined,
                reversalReason: undefined,
                remarks: ""
            });
            this.EmailDialog.close();
        },

        setupObservable: function(mParameters) {
            return new Promise((resolve, reject) => {
                const oFrom = mParameters.vFrom;
                const oTo = mParameters.vTo;
                const oCC = mParameters.vCC;
                const oSubject = mParameters.vSubject;
                const oBody = mParameters.vBody;
                const aBody = mParameters.aBody;
                const emailState = mobx.observable({
                    remarks: mParameters.remarks,
                    vFrom: oFrom,
                    vTo: oTo,
                    vCC: oCC,
                    vSubject: oSubject,
                    vBody: oBody,
                    aBody: aBody,
                    GT_TABLE_LINE1: aBody,
                    reversalReasonInputBusy: false
                });
                this.model = new MobxModel(emailState);
                this.emailState = emailState;
                resolve();
            });
        },

        takedownObservable: function() {
            //delete this.reverseState;
            delete this.emailState;
            delete this.model;
        }
    });
});