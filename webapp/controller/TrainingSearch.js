sap.ui.define([
    "sap/ui/base/ManagedObject",
    "sg/gov/jtc/JTC-InvoiceApp/model/formatter",
    "sap/ui/model/json/JSONModel",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService",
    "sap/ui/model/Sorter"
], function(ManagedObject, formatter, JSONModel, InvMaintenanceService, Sorter) {
    "use strict";

    debugger
    return ManagedObject.extend("sg.gov.jtc.JTC-InvoiceApp.controller.TrainingSearch", {
        formatter: formatter,
        constructor: function(oView) {
            debugger
            this._oSearchModel = new JSONModel({
                DateFormat: "dd.MM.YYYY",
                StartDateLow: undefined,
                StartDateHigh: undefined,
                CourseTitle: undefined,
                EmployeeName: undefined,
            }, false);
            this._InvMaintainService = new InvMaintenanceService();
            this._oTrainingFieldMap = {
                zzpernr: "PersonnelNumber",
                zzcrsid: "CourseId",
                zzename: "NameOfParticipant",
                zzcrsname: "CourseTitle",
                zzdesig: "Designation",
                zzcludiv: "ClusterDivision",
                zzdeptmt: "Department",
                zzscheme: "SchemeOfService",
                zzcostcentr: "CostCentre",
                zzglacnt: "GlAccountDerivedFromCostCentre",
                zzapprvcode: "ApprovalCode",
                zzsedate: "StartDate",
                zzedate: "EndDate",
                zztrnghours: "TrainingHours",
                zzcrsorg: "CourseOrganiser",
                zzestcost: "EstimatedCourseFees",
                zzactcost: "ActualCourseFeesLocal",
                zzactcostOst: "OverseasClaims",
                zztotalCost: "TotalActualOverseasCost",
                zztaxcode: "TaxCode",
                zzsdf: "SdfAmount",
                zzpenaltycost: "EstimatedPenaltyAmount",
                zzactpenalty: "ActualPenalty",
                zzpaydate: "PostingOrApprovalDate",
                zzstatus: "StatusOfTrainingEnrolment",
                zzaoname: "NameOfAo",
                zzaodesig: "DesignationOfAo",
                zzpsdfund: "PsdFunding",
                zzairfare: "Airfare",
                zzoscoursefee: "OverseasCourseFees",
                zzentrydat: "EntryDate"
            }
        },

        exit: function() {
            debugger
            this._oSearchModel.destroy();
            delete this._oSearchModel;
            this._TrainingSearchDialog.destroy();
            delete this._TrainingSearchDialog;
            delete this._InvMaintainService;
            delete this._sInvoiceID;
            delete this._oView;
            delete this._oSelection;
            delete this._resolve;
            delete this._oTrainingFieldMap;
        },

        open: function(oView, sInvoiceID) {
            debugger
            this._oView = oView;
            this._sInvoiceID = sInvoiceID;
            this._oSearchModel.setData({
                DateFormat: "dd.MM.YYYY",
                StartDateLow: undefined,
                StartDateHigh: undefined,
                CourseTitle: undefined,
                EmployeeName: undefined,
            });
            this._oSearchModel.setProperty("/TrainingInformation", []);
            this._oSelection = {};
            return new Promise((resolve, reject) => {
                this._resolve = resolve;
                if (!this._TrainingSearchDialog) {
                    this._TrainingSearchDialog = sap.ui.xmlfragment(
                        "sg.gov.jtc.JTC-InvoiceApp.view.TrainingSearch", this);
                    oView.addDependent(this._TrainingSearchDialog);
                    jQuery.sap.syncStyleClass(oView.getController().getOwnerComponent().getContentDensityClass(),
                        oView, this._TrainingSearchDialog);
                }
                this._TrainingSearchDialog.setModel(this._oSearchModel, "tsearch");
                this._TrainingSearchDialog.open();
            });
        },

        handleSearchTrainingLive: function() {
            debugger
            if (!this.searchTrainingDebounced) {
                this.searchTrainingDebounced = _.debounce(this.handleSearchTraining.bind(this), 1000);
            }
            this.searchTrainingDebounced();
        },

        handleSearchTraining: function() {
            debugger
            this._oSelection = {};
            this._oSearchModel.setProperty("/ResultTableBusy", true);
            const oSearchData = _.cloneDeep(this._oSearchModel.getData());
            this._InvMaintainService.searchTraining(this._sInvoiceID, oSearchData.CourseTitle, oSearchData.StartDateLow,
                    oSearchData.StartDateHigh, oSearchData.EmployeeName)
                .then(aSearchResults => {
                    let aTrainingInfoSearch = [];
                    const oTrainingSearch = _.find(aSearchResults, {
                        Name: "GT_UTI"
                    });

                    if (oTrainingSearch) {
                        aTrainingInfoSearch = JSON.parse(oTrainingSearch.Value);
                        // const aTrainingInfo = aTrainingInfoSearch.map(oValue => {
                        //     return _.mapKeys(oValue, (value, key) => {
                        //         return _.get(this._oTrainingFieldMap, key, key);
                        //     });
                        // }) || [];
                    }
                    this._oSearchModel.setProperty("/TrainingInformation", aTrainingInfoSearch);
                    this._oSearchModel.setProperty("/ResultTableBusy", false);
                }).catch(() => {
                    this._oSearchModel.setProperty("/ResultTableBusy", false);
                });
        },

        convertTrainingInfoToInternalFormat: function(aTrainInfoExternal) {
            debugger
            return aTrainInfoExternal.map(oInfo => {
                let oInfoInternal = _.mapKeys(oInfo, (infoValue, infoKey) => {
                    return _.findKey(this._oTrainingFieldMap, mapValue => {
                        return mapValue === infoKey;
                    });

                });
                delete oInfoInternal.undefined;
                return oInfoInternal;
            });
        },

        handleSelectionChange: function(oEvent) {
            debugger
            const aParams = oEvent.getParameters();

            aParams.listItems.forEach(v => {
                _.set(this._oSelection, v.getBindingContextPath("tsearch"), aParams.selected);
            });
        },

        handleAddTrainingInfo: function(oEvent) {
            debugger
            const oSelected = _.pickBy(this._oSelection, (value) => value);
            const aSelectedPaths = _.map(oSelected, (value, key) => key);
            const aSelectedData = aSelectedPaths.map(path => {
                return this._oSearchModel.getProperty(path);
            });
            //this._resolve(aSelectedData); //{D- Swami ITS-46969 23.04.2021

            //{I- Swami ITS-46969 24.04.2021
            if (sap.ui.getCore().byId("ti-search-result")._selectAllCheckBox.getSelected() === true) {
                this._resolve(this._oSearchModel.oData.TrainingInformation);
            } else {
                this._resolve(aSelectedData);
            }
            //}I- Swami ITS-46969 24.04.2021

            this._TrainingSearchDialog.close();
            // MOD006 - Bandana 31.05 - Duplicate Issue
            this._TrainingSearchDialog.destroy();
            this._TrainingSearchDialog = null;
            // MOD006 - Bandana 31.05 - Duplicate Issue
        },

        handleCancelSearch: function(oEvent) {
            debugger
            this._TrainingSearchDialog.close();
            // MOD006 - Bandana 31.05 - Duplicate Issue
            this._TrainingSearchDialog.destroy();
            this._TrainingSearchDialog = null;
            // MOD006 - Bandana 31.05 - Duplicate Issue
        },

        onAscending: function(oVent) {
            debugger
            /*	var table = this.getView.byId("ti-search-result");

            	var oItems = table.getBinding("items");

            	var oBindingPath = table.getModel().getProperty("/bindingValue");

            	var oSorter = new Sorter(oBindingPath);

            	oItems.sort(oSorter);
            	
            	//close the column events popup
            	this._oResponsivePopover.close();*/

        },
        onDescending: function(oVent) {
            debugger
            /*var table = this.getView.byId("ti-search-result");

			var oItems = table.getBinding("items");

			var oBindingPath = table.getModel().getProperty("/bindingValue");

			var oSorter = new Sorter(oBindingPath, true);

			oItems.sort(oSorter);

                        //close the column events popup
			this._oResponsivePopover.close();*/

        },

        onAfterRendering: function() {
            debugger
        }

    });
});